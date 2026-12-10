import { and, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/lib/database";

const { leads, users } = schema;
export type LeadFilters = { q?: string; status?: string; type?: string; source?: string; from?: string; to?: string; page?: string };

export function leadWhere(f: LeadFilters): SQL | undefined {
  const c: (SQL | undefined)[] = [];
  if (f.status) c.push(eq(leads.status, f.status));
  if (f.type) c.push(eq(leads.leadType, f.type));
  if (f.source) c.push(eq(leads.source, f.source));
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) c.push(gte(leads.createdAt, new Date(`${f.from}T00:00:00`)));
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) c.push(lte(leads.createdAt, new Date(`${f.to}T23:59:59`)));
  const q = (f.q || "").trim().slice(0, 80);
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    c.push(or(ilike(leads.leadNumber, like), ilike(leads.firstName, like), ilike(leads.phone, like), ilike(leads.email, like)));
  }
  return c.length ? and(...c) : undefined;
}

export function leadRows(f: LeadFilters, limit: number, offset = 0) {
  return db()
    .select({
      id: leads.id, leadNumber: leads.leadNumber, createdAt: leads.createdAt, firstName: leads.firstName, phone: leads.phone,
      email: leads.email, language: leads.language, cityName: leads.cityName, leadType: leads.leadType, vehicleStatus: leads.vehicleStatus,
      platform: leads.platform, vehicleModel: leads.vehicleModel, status: leads.status, source: leads.source,
      utmSource: leads.utmSource, utmMedium: leads.utmMedium, utmCampaign: leads.utmCampaign, manager: users.name,
    })
    .from(leads)
    .leftJoin(users, eq(users.id, leads.managerId))
    .where(leadWhere(f))
    .orderBy(desc(leads.createdAt))
    .limit(limit)
    .offset(offset);
}
