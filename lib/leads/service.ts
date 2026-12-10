import { eq, sql } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/database";
import { syncEntity } from "@/lib/sync";
import { CONSENT_VERSION, type LeadInput } from "@/lib/validation/lead";

const { leads, cities, partners, leadStatusHistory, syncLogs, conversations } = schema;

export type CreatedLead = { id: string; leadNumber: string };

export function formatLeadNumber(n: number, year = new Date().getFullYear()) {
  return `UP-${year}-${String(n).padStart(5, "0")}`;
}

/**
 * The lead flow from the brief (§6.4):
 * validate (caller) -> save in PostgreSQL -> unique number -> Google Sheets + Telegram
 * (each tracked in sync_logs, retried later if it fails) -> confirmation.
 * The lead is never lost: it is committed before any external call.
 */
export async function createLead(
  input: LeadInput,
  meta: { ipHash?: string; source?: "site" | "ai" | "ads" | "manual" } = {},
): Promise<CreatedLead> {
  if (!hasDatabase()) throw new Error("DATABASE_URL is not set");
  const d = db();

  const created = await d.transaction(async (tx) => {
    const seq = await tx.execute<{ n: string }>(sql`select nextval('lead_number_seq') as n`);
    const leadNumber = formatLeadNumber(Number(seq.rows[0].n));
    const city = await tx.query.cities.findFirst({ where: eq(cities.name, input.city) });

    let partnerId: string | null = null;
    if (input.type === "partner") {
      const [p] = await tx.insert(partners).values({
        companyName: input.company,
        contactName: input.name,
        phone: input.phone,
        email: input.email || null,
        cityId: city?.id ?? null,
        fleetSize: input.fleetSize || null,
        cooperationType: input.cooperation,
      }).returning({ id: partners.id });
      partnerId = p.id;
    }

    const source = meta.source ?? (input.chatSession ? "ai" : input.utmSource || input.utmMedium === "cpc" ? "ads" : "site");
    const [lead] = await tx.insert(leads).values({
      leadNumber,
      firstName: input.name,
      phone: input.phone,
      email: input.type === "partner" ? input.email || null : null,
      language: input.type === "recruit" ? input.language : input.locale,
      cityId: city?.id ?? null,
      cityName: input.city === "other" ? null : input.city,
      leadType: input.type,
      vehicleStatus: input.type === "recruit" ? input.vehicleStatus : input.type === "rental" ? "rent" : null,
      platform: input.type === "recruit" ? input.platform : null,
      vehicleModel: input.type === "rental" ? input.model || null : null,
      rentalStart: input.type === "rental" && input.startDate ? input.startDate : null,
      rentalPeriod: input.type === "rental" ? input.period : null,
      partnerId,
      source,
      comment: input.comment || null,
      consentVersion: CONSENT_VERSION,
      consentAt: new Date(),
      utmSource: input.utmSource || null,
      utmMedium: input.utmMedium || null,
      utmCampaign: input.utmCampaign || null,
      landingPage: input.landingPage || null,
      referrer: input.referrer || null,
      pagePath: input.pagePath || null,
      ipHash: meta.ipHash ?? null,
    }).returning({ id: leads.id, leadNumber: leads.leadNumber });

    await tx.insert(leadStatusHistory).values({ leadId: lead.id, toStatus: "NEW", note: "created" });
    if (input.chatSession) {
      await tx.update(conversations).set({ leadId: lead.id }).where(eq(conversations.sessionId, input.chatSession));
    }
    await tx.insert(syncLogs).values([
      { entityType: "lead", entityId: lead.id, destination: "sheets" },
      { entityType: "lead", entityId: lead.id, destination: "telegram" },
    ]);
    return lead;
  });

  // External delivery after commit. Failures stay in sync_logs for the retry job.
  await syncEntity("lead", created.id).catch((e) => console.error("[lead] sync error", e));
  return created;
}
