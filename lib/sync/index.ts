import { and, eq, inArray, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/database";
import { appendRow, sheetHasId, sheetsConfigured } from "@/lib/google-sheets";
import { eventMessage, leadMessage, sendTelegram, telegramConfigured } from "@/lib/telegram";

const { leads, partners, syncLogs, users } = schema;
export const MAX_ATTEMPTS = 8;

async function loadLead(id: string) {
  const d = db();
  const lead = await d.query.leads.findFirst({ where: eq(leads.id, id) });
  if (!lead) throw new Error(`lead ${id} not found`);
  const partner = lead.partnerId ? await d.query.partners.findFirst({ where: eq(partners.id, lead.partnerId) }) : null;
  const manager = lead.managerId ? await d.query.users.findFirst({ where: eq(users.id, lead.managerId) }) : null;
  return { lead, partner, manager };
}

type Loaded = Awaited<ReturnType<typeof loadLead>>;

function sheetFor(l: Loaded["lead"]) {
  return l.leadType === "rental" ? "RENTALS" : l.leadType === "partner" ? "PARTNERS" : "LEADS";
}

function sheetRow({ lead: l, partner: p, manager: m }: Loaded): (string | null)[] {
  const date = l.createdAt.toISOString().replace("T", " ").slice(0, 16);
  const type = l.leadType === "recruit" ? (l.vehicleStatus === "own" ? "Власне авто" : l.vehicleStatus === "working" ? "Вже працює" : "Оренда") : l.leadType;
  if (l.leadType === "rental")
    return [l.leadNumber, date, l.firstName, l.phone, l.language.toUpperCase(), l.cityName, l.vehicleModel, l.rentalStart, l.rentalPeriod, l.source, l.status, m?.name ?? "", l.comment];
  if (l.leadType === "partner")
    return [l.leadNumber, date, p?.companyName ?? "", l.firstName, l.phone, l.email, l.cityName, p?.fleetSize ?? "", p?.cooperationType ?? "", l.status, l.comment];
  return [l.leadNumber, date, l.firstName, l.phone, l.language.toUpperCase(), l.cityName, type, l.platform, l.source, l.utmSource, l.utmCampaign, l.status, m?.name ?? "", l.comment];
}

async function deliver(destination: string, data: Loaded, attempt: number) {
  if (destination === "sheets") {
    if (!sheetsConfigured()) return "skipped" as const;
    const sheet = sheetFor(data.lead);
    // On a retry the first try may have reached Google without us seeing the answer: check first.
    if (attempt > 0 && (await sheetHasId(sheet, data.lead.leadNumber))) return "success" as const;
    await appendRow(sheet, sheetRow(data));
    return "success" as const;
  }
  if (destination === "telegram") {
    if (!telegramConfigured()) return "skipped" as const;
    const { lead: l, partner: p } = data;
    await sendTelegram(leadMessage({
      ...l,
      cityName: l.cityName,
      rentalStart: l.rentalStart,
      companyName: p?.companyName,
      fleetSize: p?.fleetSize,
      cooperationType: p?.cooperationType,
    }));
    return "success" as const;
  }
  throw new Error(`unknown destination ${destination}`);
}

/** Run every pending/failed delivery of one entity. */
export async function syncEntity(entityType: "lead", entityId: string) {
  const d = db();
  const logs = await d.select().from(syncLogs).where(and(
    eq(syncLogs.entityType, entityType), eq(syncLogs.entityId, entityId),
    inArray(syncLogs.status, ["pending", "failed"]),
  ));
  if (!logs.length) return;
  const data = await loadLead(entityId);
  for (const log of logs) {
    try {
      const status = await deliver(log.destination, data, log.attempts);
      await d.update(syncLogs).set({
        status, errorMessage: null, attempts: log.attempts + 1, lastAttemptAt: new Date(),
        syncedAt: status === "success" ? new Date() : null,
      }).where(eq(syncLogs.id, log.id));
    } catch (e) {
      const attempts = log.attempts + 1;
      await d.update(syncLogs).set({
        status: "failed", errorMessage: String((e as Error).message).slice(0, 1000), attempts, lastAttemptAt: new Date(),
      }).where(eq(syncLogs.id, log.id));
      console.error(`[sync] ${log.destination} ${data.lead.leadNumber} attempt ${attempts}`, e);
      if (attempts === 3 && log.destination !== "telegram" && telegramConfigured()) {
        await sendTelegram(eventMessage("sync_error", `${data.lead.leadNumber} → ${log.destination}: ${(e as Error).message}`)).catch(() => {});
      }
    }
  }
}

/**
 * Retry job (call every few minutes from cron: POST /api/webhooks/sync).
 * Exponential backoff: wait 2^attempts minutes between tries, up to MAX_ATTEMPTS.
 */
export async function retryFailed(limit = 50) {
  const d = db();
  const due = await d.select({ entityType: syncLogs.entityType, entityId: syncLogs.entityId }).from(syncLogs).where(and(
    inArray(syncLogs.status, ["pending", "failed"]),
    lt(syncLogs.attempts, MAX_ATTEMPTS),
    or(
      sql`${syncLogs.lastAttemptAt} is null`,
      sql`${syncLogs.lastAttemptAt} < now() - (power(2, ${syncLogs.attempts}) * interval '1 minute')`,
    ),
  )).limit(limit);
  const ids = [...new Set(due.map((r) => r.entityId))];
  for (const id of ids) await syncEntity("lead", id).catch((e) => console.error("[sync] retry", e));
  return ids.length;
}

/** Alert managers about NEW leads untouched for STALE_LEAD_HOURS (default 2). Each lead is alerted once. */
export async function alertStaleLeads() {
  if (!telegramConfigured()) return 0;
  const hours = Number(process.env.STALE_LEAD_HOURS || 2);
  const d = db();
  const stale = await d.execute<{ id: string; lead_number: string; first_name: string; phone: string }>(sql`
    select l.id, l.lead_number, l.first_name, l.phone from leads l
    where l.status = 'NEW' and l.created_at < now() - (${hours} * interval '1 hour')
      and not exists (select 1 from sync_logs s where s.entity_id = l.id and s.destination = 'stale_alert')
    limit 20`);
  for (const r of stale.rows) {
    await sendTelegram(eventMessage("stale_lead", `${r.lead_number} · ${r.first_name} · ${r.phone} — понад ${hours} год у статусі NEW`));
    await d.insert(syncLogs).values({ entityType: "lead", entityId: r.id, destination: "stale_alert", status: "success", attempts: 1, syncedAt: new Date(), lastAttemptAt: new Date() }).onConflictDoNothing();
  }
  return stale.rows.length;
}
