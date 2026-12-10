import { currentAdmin, audit } from "@/lib/admin/session";
import { leadRows, type LeadFilters } from "../query";

export const dynamic = "force-dynamic";

/** Formula-safe CSV cell: neutralises =,+,-,@ at the start (CSV injection) and quotes. */
function cell(v: unknown) {
  let s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const user = await currentAdmin();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const f = Object.fromEntries(new URL(req.url).searchParams) as LeadFilters;
  const rows = await leadRows(f, 10000);
  const head = ["lead_number", "created_at", "name", "phone", "email", "language", "city", "type", "vehicle_status", "platform", "model", "status", "source", "utm_source", "utm_medium", "utm_campaign", "manager"];
  const lines = rows.map((r) => [r.leadNumber, r.createdAt, r.firstName, r.phone, r.email, r.language, r.cityName, r.leadType, r.vehicleStatus, r.platform, r.vehicleModel, r.status, r.source, r.utmSource, r.utmMedium, r.utmCampaign, r.manager].map(cell).join(","));
  await audit(user.id, "leads_export", "lead", undefined, { filters: f, rows: rows.length });
  return new Response("﻿" + [head.join(","), ...lines].join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="upnest-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
