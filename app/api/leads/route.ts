import { NextResponse } from "next/server";
import { hasDatabase } from "@/lib/database";
import { createLead } from "@/lib/leads/service";
import { clientIp, hashIp, rateLimit } from "@/lib/security/rate-limit";
import { fieldErrors, leadSchema } from "@/lib/validation/lead";

/**
 * POST /api/leads — create a lead from any of the three site forms.
 * Body: see lib/validation/lead.ts. Responses: 201 {leadNumber}, 422 {errors}, 429, 503.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  // Honeypot: bots fill the hidden field; answer like a success, store nothing.
  if (body && typeof body === "object" && "website" in body && String((body as Record<string, unknown>).website || "").trim()) {
    return NextResponse.json({ ok: true, leadNumber: "UP-0000-00000" }, { status: 201 });
  }

  const ip = clientIp(req);
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, errors: fieldErrors(parsed.error) }, { status: 422 });
  }

  if (!hasDatabase()) {
    console.error("[leads] DATABASE_URL missing");
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const ipHash = hashIp(ip);
  if (!(await rateLimit(`lead:${ipHash}`, 5, 600))) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  try {
    const lead = await createLead(parsed.data, { ipHash });
    return NextResponse.json({ ok: true, leadNumber: lead.leadNumber }, { status: 201 });
  } catch (e) {
    console.error("[leads] create failed", e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
