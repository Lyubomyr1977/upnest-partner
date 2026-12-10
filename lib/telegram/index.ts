/**
 * Telegram Bot API, server only. The token never reaches the browser or Git (§8.3).
 * Messages go only to the chat IDs listed in TELEGRAM_CHAT_ID (comma separated).
 */
export function telegramConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

export function allowedChatIds(): string[] {
  return (process.env.TELEGRAM_CHAT_ID || "").split(",").map((s) => s.trim()).filter(Boolean);
}

const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!);

export async function sendTelegram(html: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = allowedChatIds();
  if (!token || !chats.length) throw new Error("telegram not configured");
  for (const chat of chats) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: html, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`telegram ${res.status} ${body.slice(0, 200)}`);
    }
  }
}

const typeLabel: Record<string, string> = {
  recruit: "Рекрутинг",
  rental: "Оренда авто",
  partner: "B2B-партнер",
};
const vehicleLabel: Record<string, string> = { own: "Власний автомобіль", rent: "Потрібна оренда", working: "Вже працює в TAXI" };
const sourceLabel: Record<string, string> = { site: "Сайт", ai: "AI-асистент", ads: "Реклама", manual: "Вручну" };

export type LeadMessage = {
  leadNumber: string;
  leadType: string;
  firstName: string;
  phone: string;
  email?: string | null;
  cityName?: string | null;
  language: string;
  vehicleStatus?: string | null;
  platform?: string | null;
  vehicleModel?: string | null;
  rentalStart?: string | null;
  rentalPeriod?: string | null;
  companyName?: string | null;
  fleetSize?: string | null;
  cooperationType?: string | null;
  source: string;
  utmSource?: string | null;
  utmCampaign?: string | null;
  comment?: string | null;
  createdAt: Date;
};

/** Message format from the brief (§8.1). */
export function leadMessage(l: LeadMessage): string {
  const title =
    l.leadType === "rental" ? "НОВА ЗАЯВКА НА ОРЕНДУ" : l.leadType === "partner" ? "НОВИЙ B2B-ЗАПИТ" : "НОВА ЗАЯВКА UPNEST";
  const type = l.leadType === "recruit" ? vehicleLabel[l.vehicleStatus ?? ""] ?? typeLabel.recruit : typeLabel[l.leadType];
  const lines = [
    `<b>${title}</b>`,
    "",
    `Номер: <b>${esc(l.leadNumber)}</b>`,
    "",
    l.companyName && `Компанія: ${esc(l.companyName)}`,
    `Ім’я: ${esc(l.firstName)}`,
    `Телефон: ${esc(l.phone)}`,
    l.email && `Email: ${esc(l.email)}`,
    `Місто: ${esc(l.cityName || "—")}`,
    `Мова: ${l.language.toUpperCase()}`,
    `Тип: ${esc(type)}`,
    l.platform && l.platform !== "any" && `Платформа: ${esc(l.platform)}`,
    l.vehicleModel && `Модель: ${esc(l.vehicleModel)}`,
    l.rentalStart && `Початок оренди: ${esc(l.rentalStart)}`,
    l.rentalPeriod && `Період: ${esc(l.rentalPeriod)}`,
    l.fleetSize && `Авто/водіїв: ${esc(l.fleetSize)}`,
    l.cooperationType && `Співпраця: ${esc(l.cooperationType)}`,
    `Джерело: ${sourceLabel[l.source] ?? esc(l.source)}${l.utmSource ? ` (${esc(l.utmSource)}${l.utmCampaign ? ` / ${esc(l.utmCampaign)}` : ""})` : ""}`,
    `Дата: ${l.createdAt.toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })}`,
    l.comment && `Коментар: ${esc(l.comment.slice(0, 600))}`,
    "",
    "Статус: Нова заявка.",
  ];
  return lines.filter((x) => x !== null && x !== undefined && x !== false).join("\n");
}

export function eventMessage(kind: "sync_error" | "stale_lead" | "ai_handoff", text: string) {
  const title = { sync_error: "⚠️ ПОМИЛКА СИНХРОНІЗАЦІЇ", stale_lead: "⏰ ЗАЯВКА ДОВГО НЕ ОБРОБЛЯЄТЬСЯ", ai_handoff: "🤖 AI ПРОСИТЬ МЕНЕДЖЕРА" }[kind];
  return `<b>${title}</b>\n\n${esc(text)}`;
}
