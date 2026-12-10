"use server";

import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, clearSession, requireAdmin, setSession } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { LEAD_STATUSES } from "@/lib/database/schema";
import { hashIp, rateLimit } from "@/lib/security/rate-limit";
import { verifyPassword } from "@/lib/security/password";
import { syncEntity } from "@/lib/sync";

const { users, leads, leadStatusHistory, vehicles, vehicleImages, knowledgeBase, syncLogs, conversations } = schema;

/* ── Auth ───────────────────────────────────────────── */

export async function login(_: { error?: string; email?: string } | undefined, form: FormData): Promise<{ error?: string; email?: string }> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (!(await rateLimit(`login:${hashIp(ip)}`, 8, 900))) return { error: "Забагато спроб. Спробуйте через 15 хвилин.", email: String(form.get("email") || "") };

  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const u = email ? await db().query.users.findFirst({ where: eq(users.email, email) }) : undefined;
  const ok = await verifyPassword(password, u?.passwordHash ?? "scrypt$00$00");
  if (!u || !u.active || !ok) {
    await audit(null, "login_failed", "user", u?.id, { email });
    return { error: "Невірний email або пароль.", email };
  }
  await setSession(u.id);
  await audit(u.id, "login", "user", u.id);
  redirect("/admin");
}

export async function logout() {
  await clearSession();
  redirect("/admin/login");
}

/* ── Leads ──────────────────────────────────────────── */

const leadUpdate = z.object({
  id: z.uuid(),
  status: z.enum(LEAD_STATUSES),
  managerId: z.union([z.uuid(), z.literal("")]),
  note: z.string().trim().max(2000),
});

export async function updateLead(form: FormData) {
  const user = await requireAdmin();
  const p = leadUpdate.parse(Object.fromEntries(form));
  const d = db();
  const lead = await d.query.leads.findFirst({ where: eq(leads.id, p.id) });
  if (!lead || lead.anonymizedAt) return;
  const managerId = p.managerId || null;

  await d.transaction(async (tx) => {
    await tx.update(leads).set({ status: p.status, managerId, updatedAt: new Date() }).where(eq(leads.id, p.id));
    if (lead.status !== p.status || p.note) {
      await tx.insert(leadStatusHistory).values({ leadId: p.id, fromStatus: lead.status, toStatus: p.status, note: p.note || null, userId: user.id });
    }
  });
  await audit(user.id, "lead_update", "lead", p.id, { from: lead.status, to: p.status, managerId, note: Boolean(p.note) });
  revalidatePath(`/admin/leads/${p.id}`);
}

/** RODO: wipe personal data, keep the anonymous record for statistics. */
export async function anonymizeLead(form: FormData) {
  const user = await requireAdmin("admin");
  const id = z.uuid().parse(form.get("id"));
  const d = db();
  await d.transaction(async (tx) => {
    await tx.update(leads).set({
      firstName: "—", phone: "—", email: null, comment: null, ipHash: null, referrer: null,
      anonymizedAt: new Date(), updatedAt: new Date(),
    }).where(and(eq(leads.id, id), isNull(leads.anonymizedAt)));
    await tx.update(leadStatusHistory).set({ note: null }).where(eq(leadStatusHistory.leadId, id));
    const convs = await tx.select({ id: conversations.id }).from(conversations).where(eq(conversations.leadId, id));
    for (const c of convs) await tx.delete(conversations).where(eq(conversations.id, c.id));
  });
  await audit(user.id, "lead_anonymize", "lead", id);
  revalidatePath(`/admin/leads/${id}`);
}

/* ── Vehicles ───────────────────────────────────────── */

const intOrNull = z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(1_000_000).nullable());
const vehicleSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]),
  brand: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  year: z.coerce.number().int().min(1990).max(2100),
  engine: z.enum(["hybrid", "petrol", "lpg", "diesel", "electric"]),
  transmission: z.enum(["automatic", "manual"]),
  bodyType: z.enum(["sedan", "estate", "hatchback", "suv", "van"]),
  rentalPrice: intOrNull,
  rentalPeriod: z.string().trim().max(40),
  deposit: intOrNull,
  extraFees: z.string().trim().max(1000),
  terms: z.string().trim().max(2000),
  cityId: z.union([z.uuid(), z.literal("")]),
  availabilityStatus: z.enum(["available", "reserved", "rented"]),
  description: z.string().trim().max(2000),
  images: z.string().max(4000),
});

export async function saveVehicle(form: FormData) {
  const user = await requireAdmin("admin");
  const p = vehicleSchema.parse(Object.fromEntries(form));
  const values = {
    brand: p.brand, model: p.model, year: p.year, engine: p.engine, transmission: p.transmission, bodyType: p.bodyType,
    rentalPrice: p.rentalPrice, rentalPeriod: p.rentalPeriod || null, deposit: p.deposit,
    extraFees: p.extraFees || null, terms: p.terms || null, cityId: p.cityId || null,
    availabilityStatus: p.availabilityStatus, description: p.description || null, updatedAt: new Date(),
  };
  const urls = p.images.split(/\s+/).map((s) => s.trim()).filter((s) => /^(https:\/\/|\/)[^\s"'<>]+$/.test(s)).slice(0, 12);
  const d = db();
  const id = await d.transaction(async (tx) => {
    let vid = p.id;
    if (vid) await tx.update(vehicles).set(values).where(eq(vehicles.id, vid));
    else vid = (await tx.insert(vehicles).values(values).returning({ id: vehicles.id }))[0].id;
    await tx.delete(vehicleImages).where(eq(vehicleImages.vehicleId, vid));
    if (urls.length) {
      await tx.insert(vehicleImages).values(urls.map((u, i) => ({ vehicleId: vid, imageUrl: u, sortOrder: i, altText: `${p.brand} ${p.model}` })));
    }
    return vid;
  });
  await audit(user.id, p.id ? "vehicle_update" : "vehicle_create", "vehicle", id);
  revalidatePath("/[locale]/samochody", "page");
  redirect("/admin/vehicles");
}

export async function toggleVehicle(form: FormData) {
  const user = await requireAdmin("admin");
  const id = z.uuid().parse(form.get("id"));
  const v = await db().query.vehicles.findFirst({ where: eq(vehicles.id, id) });
  if (!v) return;
  await db().update(vehicles).set({ active: !v.active, updatedAt: new Date() }).where(eq(vehicles.id, id));
  await audit(user.id, v.active ? "vehicle_hide" : "vehicle_show", "vehicle", id);
  revalidatePath("/admin/vehicles");
  revalidatePath("/[locale]/samochody", "page");
}

/* ── Knowledge base ─────────────────────────────────── */

const kbSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]),
  category: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(8000),
  language: z.enum(["pl", "uk", "ru", "en"]),
});

export async function saveKnowledge(form: FormData) {
  const user = await requireAdmin("admin");
  const p = kbSchema.parse(Object.fromEntries(form));
  const d = db();
  let id = p.id;
  if (id) {
    const cur = await d.query.knowledgeBase.findFirst({ where: eq(knowledgeBase.id, id) });
    await d.update(knowledgeBase).set({ category: p.category, title: p.title, content: p.content, language: p.language, version: (cur?.version ?? 0) + 1, updatedAt: new Date() }).where(eq(knowledgeBase.id, id));
  } else {
    id = (await d.insert(knowledgeBase).values({ category: p.category, title: p.title, content: p.content, language: p.language }).returning({ id: knowledgeBase.id }))[0].id;
  }
  await audit(user.id, p.id ? "kb_update" : "kb_create", "knowledge", id);
  redirect(`/admin/knowledge?lang=${p.language}`);
}

export async function toggleKnowledge(form: FormData) {
  const user = await requireAdmin("admin");
  const id = z.uuid().parse(form.get("id"));
  const e = await db().query.knowledgeBase.findFirst({ where: eq(knowledgeBase.id, id) });
  if (!e) return;
  await db().update(knowledgeBase).set({ active: !e.active, updatedAt: new Date() }).where(eq(knowledgeBase.id, id));
  await audit(user.id, e.active ? "kb_disable" : "kb_enable", "knowledge", id);
  revalidatePath("/admin/knowledge");
}

/* ── Sync & conversations ───────────────────────────── */

export async function retrySync(form: FormData) {
  const user = await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  const row = await db().query.syncLogs.findFirst({ where: eq(syncLogs.id, id) });
  if (!row || row.entityType !== "lead") return;
  await syncEntity("lead", row.entityId).catch((e) => console.error("[admin] retry", e));
  await audit(user.id, "sync_retry", "sync", id);
  revalidatePath("/admin/sync");
}

export async function closeConversation(form: FormData) {
  const user = await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  await db().update(conversations).set({ needsManager: false, endedAt: new Date() }).where(eq(conversations.id, id));
  await audit(user.id, "conversation_close", "conversation", id);
  revalidatePath(`/admin/conversations/${id}`);
}
