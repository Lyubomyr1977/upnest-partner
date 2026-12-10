/**
 * AI assistant (spec §7). Answers only from the approved knowledge base, never invents prices,
 * cars, earnings or legal requirements, and hands the person to a manager when it cannot answer.
 *
 * It never writes personal data itself: to apply, it asks the widget to open a short form,
 * where the person types their phone and gives consent. That form posts to /api/leads.
 */
import Anthropic from "@anthropic-ai/sdk";
import { and, asc, desc, eq } from "drizzle-orm";
import { starterKnowledge } from "@/content/knowledge";
import { db, hasDatabase, schema } from "@/lib/database";
import { eventMessage, sendTelegram, telegramConfigured } from "@/lib/telegram";

const { conversations, messages, knowledgeBase } = schema;

export type ChatLang = "pl" | "uk" | "ru" | "en";
export type ChatTurn = { role: "user" | "assistant"; text: string };
export type ChatAction =
  | { kind: "apply"; leadType: "recruit" | "rental" | "partner"; vehicleStatus: "own" | "rent" | "working" | null }
  | { kind: "manager" };
export type ChatResult = { reply: string; actions: ChatAction[]; unavailable?: boolean };

const MODEL = process.env.AI_MODEL || "claude-opus-5-5";
const HISTORY_LIMIT = 20;

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY) && process.env.AI_ENABLED !== "0";
}

const LANG_NAME: Record<ChatLang, string> = { pl: "Polish", uk: "Ukrainian", ru: "Russian", en: "English" };

const FALLBACK: Record<ChatLang, string> = {
  pl: "Asystent jest chwilowo niedostępny. Zostaw zgłoszenie, a menedżer odpowie na Twoje pytania.",
  uk: "Асистент тимчасово недоступний. Залиште заявку, і менеджер відповість на ваші запитання.",
  ru: "Ассистент временно недоступен. Оставьте заявку, и менеджер ответит на ваши вопросы.",
  en: "The assistant is unavailable right now. Leave a request and a manager will answer your questions.",
};

async function loadKnowledge(lang: ChatLang): Promise<string> {
  let rows: { category: string; title: string; content: string }[] = [];
  if (hasDatabase()) {
    rows = await db()
      .select({ category: knowledgeBase.category, title: knowledgeBase.title, content: knowledgeBase.content })
      .from(knowledgeBase)
      .where(and(eq(knowledgeBase.language, lang), eq(knowledgeBase.active, true)))
      .orderBy(asc(knowledgeBase.category));
  }
  if (rows.length === 0) rows = starterKnowledge.filter((e) => e.language === lang);
  return rows.map((r) => `<entry category="${r.category}" title="${r.title}">\n${r.content}\n</entry>`).join("\n");
}

function systemPrompt(lang: ChatLang, knowledge: string) {
  return `You are the website assistant of UPNEST PARTNER, a company in Warsaw that helps people start work as taxi drivers on Uber, Bolt and FREENOW, rent a car from its partner NZT Cars, connect their own car, or cooperate as a business partner.

Who you talk to: visitors of the website, often new to Poland and to taxi work. Write in ${LANG_NAME[lang]}, unless the visitor clearly writes in another of Polish, Ukrainian, Russian or English; then use theirs. Keep answers short (2 to 5 sentences), plain and friendly, with no markdown headings or tables.

What you know: only the approved knowledge base below. It is the company's confirmed text. Answer from it, and when it does not cover a question, say so plainly and offer a manager.

Why the limits matter: the company publishes prices, deposits, commissions, earnings, car availability and legal conditions only after confirming them, and a wrong figure from you would mislead a driver making a money decision. So never state or estimate any amount, never promise income or approval, never say a specific car is available, and never explain legal or tax requirements beyond what the knowledge base says. For those questions, say a manager confirms them and offer the request form.

How you help the visitor move forward:
- First learn what they need: taxi work, car rental, connecting their own car, or business cooperation.
- When they want to apply, rent, or talk to someone about their case, call offer_application with the matching type. The site then shows a short form where they enter their own contact details and consent. Never ask them to type a phone number, email or documents into the chat.
- Call request_manager when they ask for a person, when the knowledge base has no answer to something that matters to them, or when the case is complex (accident, debt, documents problem, complaint).

<knowledge_base>
${knowledge}
</knowledge_base>`;
}

const tools: Anthropic.Beta.BetaTool[] = [
  {
    name: "offer_application",
    description:
      "Show the visitor the site's request form inside the chat, prefilled with what they need. Use it when the visitor wants to apply for taxi work, rent a car, connect their own car or discuss business cooperation. The visitor fills in their contact details and consent themselves.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        lead_type: { type: "string", enum: ["recruit", "rental", "partner"], description: "recruit: taxi work (also own car); rental: car rental; partner: business cooperation" },
        vehicle_status: { type: ["string", "null"], enum: ["own", "rent", "working", null], description: "For recruit only: own car, needs a rental, or already working as a driver. null when unknown or not recruit." },
      },
      required: ["lead_type", "vehicle_status"],
      additionalProperties: false,
    },
  },
  {
    name: "request_manager",
    description:
      "Alert a human manager about this conversation. Use when the visitor asks for a person, when the knowledge base cannot answer a question that matters to them, or when the case is complex. Tell the visitor a manager will follow up and offer the request form so the manager can reach them.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        reason: { type: "string", enum: ["visitor_asked", "no_answer", "complex_case"] },
        summary: { type: "string", description: "One or two sentences for the manager, in Ukrainian: what the visitor needs. No personal data." },
      },
      required: ["reason", "summary"],
      additionalProperties: false,
    },
  },
];

let client: Anthropic | null = null;
function anthropic() {
  client ??= new Anthropic();
  return client;
}

async function getConversation(sessionId: string, lang: ChatLang) {
  const d = db();
  const found = await d.query.conversations.findFirst({ where: eq(conversations.sessionId, sessionId) });
  if (found) return found;
  const [c] = await d.insert(conversations).values({ sessionId, language: lang }).onConflictDoNothing().returning();
  return c ?? (await d.query.conversations.findFirst({ where: eq(conversations.sessionId, sessionId) }))!;
}

async function loadHistory(conversationId: string): Promise<ChatTurn[]> {
  const rows = await db()
    .select({ senderType: messages.senderType, messageText: messages.messageText })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(HISTORY_LIMIT);
  return rows
    .reverse()
    .filter((r) => r.senderType === "user" || r.senderType === "assistant")
    .map((r) => ({ role: r.senderType as "user" | "assistant", text: r.messageText }));
}

/** Join consecutive turns of the same role so the API gets a strictly alternating list starting with the user. */
function toMessages(turns: ChatTurn[]): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = [];
  for (const t of turns) {
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content = `${last.content as string}\n\n${t.text}`;
    else if (out.length || t.role === "user") out.push({ role: t.role, content: t.text });
  }
  return out;
}

export async function chat(input: { sessionId: string; lang: ChatLang; text: string; history?: ChatTurn[] }): Promise<ChatResult> {
  const { sessionId, lang, text } = input;
  if (!aiEnabled()) return { reply: FALLBACK[lang], actions: [{ kind: "manager" }], unavailable: true };

  const persist = hasDatabase();
  const conv = persist ? await getConversation(sessionId, lang) : null;
  const history = conv ? await loadHistory(conv.id) : (input.history ?? []).slice(-HISTORY_LIMIT);
  let userMessageId: string | null = null;
  if (conv) {
    const [m] = await db().insert(messages).values({ conversationId: conv.id, senderType: "user", messageText: text }).returning({ id: messages.id });
    userMessageId = m.id;
  }

  const apiMessages = toMessages([...history, { role: "user", text }]);
  const system = systemPrompt(lang, await loadKnowledge(lang));
  const actions: ChatAction[] = [];
  let reply = "";

  try {
    for (let round = 0; round < 3; round++) {
      const res = await anthropic().beta.messages.create({
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        model: MODEL,
        max_tokens: 16000,
        output_config: { effort: "low" },
        system,
        tools,
        messages: apiMessages,
      });

      if (res.stop_reason === "refusal") {
        reply = FALLBACK[lang];
        break;
      }

      const texts = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text);
      if (texts.length) reply = texts.join("\n").trim();

      const toolUses = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (res.stop_reason !== "tool_use" || toolUses.length === 0) break;

      apiMessages.push({ role: "assistant", content: res.content });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const use of toolUses) {
        results.push({ type: "tool_result", tool_use_id: use.id, content: await runTool(use, { conv, userMessageId, actions, lang, question: text }) });
      }
      apiMessages.push({ role: "user", content: results });
    }
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error("[ai] api error", e.status, e.message);
    else console.error("[ai] error", e);
    return { reply: FALLBACK[lang], actions: [{ kind: "manager" }], unavailable: true };
  }

  if (!reply) reply = FALLBACK[lang];
  if (conv) await db().insert(messages).values({ conversationId: conv.id, senderType: "assistant", messageText: reply });
  return { reply, actions };
}

async function runTool(
  use: Anthropic.Beta.BetaToolUseBlock,
  ctx: { conv: { id: string; sessionId: string } | null; userMessageId: string | null; actions: ChatAction[]; lang: ChatLang; question: string },
): Promise<string> {
  const args = use.input as Record<string, unknown>;
  if (use.name === "offer_application") {
    const leadType = args.lead_type as "recruit" | "rental" | "partner";
    const vs = args.vehicle_status as "own" | "rent" | "working" | null;
    if (!["recruit", "rental", "partner"].includes(leadType)) return "Error: unknown lead_type.";
    ctx.actions.push({ kind: "apply", leadType, vehicleStatus: leadType === "recruit" ? vs : null });
    return "The form is now shown under your message. Tell the visitor in one sentence to fill it in; do not ask for their details in the chat.";
  }
  if (use.name === "request_manager") {
    const reason = String(args.reason);
    const summary = String(args.summary || "").slice(0, 500);
    if (!ctx.actions.some((a) => a.kind === "manager")) ctx.actions.push({ kind: "manager" });
    if (ctx.conv) {
      const d = db();
      await d.update(conversations).set({ needsManager: true }).where(eq(conversations.id, ctx.conv.id));
      if (reason === "no_answer" && ctx.userMessageId) {
        await d.update(messages).set({ unanswered: true }).where(eq(messages.id, ctx.userMessageId));
      }
    }
    if (telegramConfigured()) {
      const text = `Мова: ${ctx.lang.toUpperCase()}\nПричина: ${reason}\nСуть: ${summary}\nПитання: ${ctx.question.slice(0, 300)}\nРозмова: ${ctx.conv?.sessionId ?? "—"}`;
      await sendTelegram(eventMessage("ai_handoff", text)).catch((e) => console.error("[ai] telegram", e));
    }
    return "A manager has been alerted. Tell the visitor a manager will follow up, and that leaving a request through the form lets the manager contact them.";
  }
  return `Error: unknown tool ${use.name}.`;
}
