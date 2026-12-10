import { NextResponse } from "next/server";
import { alertStaleLeads, retryFailed } from "@/lib/sync";

/**
 * Cron endpoint: retries failed Google Sheets / Telegram deliveries and alerts about stale leads.
 * Call every 5 minutes with header `authorization: Bearer $CRON_SECRET`.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const retried = await retryFailed();
  const stale = await alertStaleLeads();
  return NextResponse.json({ ok: true, retried, stale });
}

export const GET = POST; // Vercel Cron sends GET
