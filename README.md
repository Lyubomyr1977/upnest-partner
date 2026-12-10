# UPNEST PARTNER

Website for taxi driver recruiting in Warsaw: four languages (PL default, UK, RU, EN), a car rental catalogue,
own-car onboarding, B2B partners, lead forms with a PostgreSQL store, Telegram alerts and Google Sheets sync.

Built to the spec "ТЗ v1.0, 09.12.2026".

## Stack

- Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript
- PostgreSQL + Drizzle ORM (migrations in `drizzle/`)
- Zod validation, plain CSS (`app/globals.css`)
- Telegram Bot API and Google Sheets API called only from the server

## Run locally

```bash
npm install
cp .env.example .env.local        # fill DATABASE_URL at least
npm run db:migrate                # creates the tables
ADMIN_PASSWORD=... npm run db:seed  # cities, first admin, starter AI knowledge base
npm run dev                       # http://localhost:3000 -> /pl
```

Checks: `npm run typecheck`, `npm test` (Vitest), `npm run build`.

## Environments

- **Dev**: `.env.local`, local Postgres, Telegram/Sheets may stay empty (deliveries are logged as `skipped`).
- **Prod**: the same variables in the hosting panel (Vercel, a VPS with Node 22, etc.) and a managed Postgres.
  Secrets live only in server variables; nothing secret has a `NEXT_PUBLIC_` prefix.

## URLs and languages

| Page | PL / UK / RU | EN |
|---|---|---|
| Taxi jobs | `/{pl,uk,ru}/praca-taxi` | `/en/taxi-jobs` |
| Cars | `/…/samochody` | `/en/cars` |
| Own car | `/…/wlasne-auto` | `/en/own-car` |
| Partners | `/…/partnerzy` | `/en/partners` |
| Application | `/…/zgloszenie?kind=recruit\|rental\|partner` | `/en/apply` |

`/` redirects by the saved language (cookie `NEXT_LOCALE`), then by `Accept-Language`, else to `/pl`.
Every page has `hreflang` alternates and a canonical link; `sitemap.xml` lists all languages.

## Lead flow (spec §6.4)

`POST /api/leads` → origin check → honeypot → Zod → rate limit (5 per 10 min per IP hash) →
one DB transaction (number `UP-2026-00001` from a sequence, lead, status history, sync jobs) →
Telegram + Google Sheets after commit. A failed delivery stays in `sync_logs` and is retried with backoff;
the lead is never lost because the database is written first.

Cron (every 5 minutes): `POST /api/webhooks/sync` with header `Authorization: Bearer $CRON_SECRET`.
It retries failed deliveries and sends a Telegram alert for leads still `NEW` after `STALE_LEAD_HOURS`.

### API

`POST /api/leads` body (JSON):

```json
{ "type": "recruit", "name": "Jan", "phone": "+48 500 000 000", "language": "pl", "city": "Warszawa",
  "vehicleStatus": "rent", "platform": "any", "comment": "", "consent": true, "locale": "pl",
  "utmSource": "", "landingPage": "/pl", "referrer": "" }
```

`type: "rental"` adds `model`, `startDate`, `period`; `type: "partner"` adds `company`, `email`, `fleetSize`, `cooperation`.
Answers: `201 {ok, leadNumber}`, `422 {errors}`, `429` rate limit, `403` foreign origin, `503` no database.

## Telegram

1. Create a bot with @BotFather, copy the token to `TELEGRAM_BOT_TOKEN`.
2. Add the bot to the managers' group, get the chat id, put it in `TELEGRAM_CHAT_ID` (several: comma-separated).

## Google Sheets

1. Create a service account in Google Cloud, enable the Sheets API, download its JSON key.
2. Share the spreadsheet with the service account email (Editor).
3. Create sheets `LEADS`, `RENTALS`, `PARTNERS`, `VEHICLES`, `STATISTICS`.
4. Set `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`.

PostgreSQL stays the main store; the sheet is a copy for managers. Rows are deduplicated by lead number.

## AI assistant (spec §7)

A chat widget on every page (`components/AssistantWidget.tsx`) calls `POST /api/ai/chat`
(`{sessionId, lang, text}`, 30 messages per 10 minutes per IP).
The server (`lib/ai/assistant.ts`) uses the Anthropic API with the active `knowledge_base` entries of the visitor's language
as its only source. It never quotes prices, earnings, car availability or legal requirements.

It has two tools: `offer_application` opens the request form inside the chat, where the visitor types their own phone
and gives consent (the AI never collects personal data itself; the lead gets `source = ai` and is linked to the conversation);
`request_manager` marks the conversation for a manager, flags an unanswered question and sends a Telegram alert.
Conversations and messages are stored in `conversations` / `messages`.

Set `ANTHROPIC_API_KEY` (and optionally `AI_MODEL`, default `claude-opus-5-5`). `AI_ENABLED=0` switches the assistant off:
the widget then offers the request form instead.

## Admin panel (spec §11)

`/admin` (not indexed). Sign-in with email and password (scrypt hashes, an HMAC-signed httpOnly cookie for 12 hours,
8 attempts per 15 minutes). Needs `ADMIN_SESSION_SECRET` of 32+ characters. The first admin comes from `npm run db:seed`.

| Section | Manager | Admin |
|---|---|---|
| Dashboard: leads per day/week, funnel, sources, sync errors, AI handoffs | ✓ | ✓ |
| Leads: search, filters, status, assignee, notes with history, CSV export | ✓ | ✓ |
| AI conversations, unanswered questions | ✓ | ✓ |
| Sync errors with a retry button | ✓ | ✓ |
| Vehicles: add, edit, photos, hide | | ✓ |
| AI knowledge base per language, versions | | ✓ |
| RODO: erase a lead's personal data | | ✓ |
| Audit log of every admin action | | ✓ |

Erasing a lead wipes name, phone, email, comment and the AI conversation in the database. Rows already copied
to Google Sheets must be removed there by hand.

## Content that waits for the client

Prices, earnings, contacts, the NZT Cars car list and photos, the logo and company registration data are placeholders
until confirmed. The car catalogue shows six stand-in cars only in development (`SHOW_SAMPLE_CARS=1` to force).
