import { createSign } from "node:crypto";

/**
 * Google Sheets API with a service account (no extra dependency).
 * Env: GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY.
 * Share the spreadsheet with the service account e-mail (Editor).
 * Sheets: LEADS, RENTALS, PARTNERS, VEHICLES, STATISTICS (§9).
 */
export function sheetsConfigured() {
  return Boolean(process.env.GOOGLE_SHEETS_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY);
}

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const key = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = createSign("RSA-SHA256").update(unsigned).sign(key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`google auth ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, exp: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

async function api(path: string, init?: RequestInit) {
  const id = process.env.GOOGLE_SHEETS_ID!;
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json", ...(init?.headers || {}) },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`sheets ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
  return res.json();
}

/** True if the first column of the sheet already holds this id (protection against duplicates on retry). */
export async function sheetHasId(sheet: string, id: string): Promise<boolean> {
  const json = (await api(`/values/${encodeURIComponent(`${sheet}!A:A`)}`)) as { values?: string[][] };
  return (json.values || []).some((r) => r[0] === id);
}

export async function appendRow(sheet: string, row: (string | number | null | undefined)[]) {
  await api(`/values/${encodeURIComponent(`${sheet}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
    method: "POST",
    body: JSON.stringify({ values: [row.map((v) => (v == null ? "" : v))] }),
  });
}

export async function readRows(sheet: string): Promise<string[][]> {
  const json = (await api(`/values/${encodeURIComponent(sheet)}`)) as { values?: string[][] };
  return json.values || [];
}

/** Column order of each sheet; the first row of each sheet should hold these headers. */
export const SHEET_HEADERS = {
  LEADS: ["Lead ID", "Дата", "Ім’я", "Телефон", "Мова", "Місто", "Тип", "Платформа", "Джерело", "UTM source", "UTM campaign", "Статус", "Менеджер", "Коментар"],
  RENTALS: ["Lead ID", "Дата", "Ім’я", "Телефон", "Мова", "Місто", "Модель", "Початок", "Період", "Джерело", "Статус", "Менеджер", "Коментар"],
  PARTNERS: ["Lead ID", "Дата", "Компанія", "Контакт", "Телефон", "Email", "Місто", "Авто/водіїв", "Тип співпраці", "Статус", "Коментар"],
  VEHICLES: ["id", "brand", "model", "year", "body", "engine", "gearbox", "price", "period", "deposit", "extra", "terms", "status", "city", "photos"],
} as const;
