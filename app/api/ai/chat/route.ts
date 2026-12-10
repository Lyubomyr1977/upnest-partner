import { NextResponse } from "next/server";
import { z } from "zod";
import { chat } from "@/lib/ai/assistant";
import { clientIp, hashIp, rateLimit } from "@/lib/security/rate-limit";

const body = z.object({
  sessionId: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  lang: z.enum(["pl", "uk", "ru", "en"]),
  text: z.string().trim().min(1).max(1000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(20)
    .optional(),
});

/** POST /api/ai/chat — one visitor message in, one assistant reply out. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const parsed = body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid" }, { status: 422 });

  const ipHash = hashIp(clientIp(req));
  if (!(await rateLimit(`ai:${ipHash}`, 30, 600))) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }
  try {
    const result = await chat(parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("[ai] route", e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
