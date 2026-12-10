import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { LEAD_STATUSES } from "@/lib/database/schema";
import { anonymizeLead, updateLead } from "../../actions";
import { AdminShell, STATUS_LABEL, TYPE_LABEL, fmtDate } from "../../AdminNav";

export const dynamic = "force-dynamic";
const { leads, users, leadStatusHistory, partners, syncLogs, conversations, messages } = schema;

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = db();
  const lead = await d.query.leads.findFirst({ where: eq(leads.id, id) });
  if (!lead) notFound();

  const [managers, history, partner, syncs, conv] = await Promise.all([
    d.select({ id: users.id, name: users.name }).from(users).where(eq(users.active, true)).orderBy(asc(users.name)),
    d.select({ h: leadStatusHistory, by: users.name }).from(leadStatusHistory).leftJoin(users, eq(users.id, leadStatusHistory.userId)).where(eq(leadStatusHistory.leadId, id)).orderBy(desc(leadStatusHistory.createdAt)),
    lead.partnerId ? d.query.partners.findFirst({ where: eq(partners.id, lead.partnerId) }) : null,
    d.select().from(syncLogs).where(eq(syncLogs.entityId, id)),
    d.query.conversations.findFirst({ where: eq(conversations.leadId, id) }),
  ]);
  const chat = conv ? await d.select().from(messages).where(eq(messages.conversationId, conv.id)).orderBy(asc(messages.createdAt)) : [];

  const rows: [string, React.ReactNode][] = [
    ["Ім’я", lead.firstName],
    ["Телефон", <a key="p" href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}>{lead.phone}</a>],
    ["Email", lead.email ?? "—"],
    ["Мова спілкування", lead.language.toUpperCase()],
    ["Місто", lead.cityName ?? "—"],
    ["Тип", TYPE_LABEL[lead.leadType] ?? lead.leadType],
    ["Авто", lead.vehicleStatus ?? "—"],
    ["Платформа", lead.platform ?? "—"],
    ["Модель", lead.vehicleModel ?? "—"],
    ["Початок оренди", lead.rentalStart ?? "—"],
    ["Період", lead.rentalPeriod ?? "—"],
    ["Компанія", partner ? `${partner.companyName}${partner.fleetSize ? `, автопарк ${partner.fleetSize}` : ""}, ${partner.cooperationType}` : "—"],
    ["Коментар", lead.comment ?? "—"],
    ["Джерело", lead.source],
    ["UTM", [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" / ") || "—"],
    ["Сторінка входу", lead.landingPage ?? "—"],
    ["Реферер", lead.referrer ?? "—"],
    ["Сторінка форми", lead.pagePath ?? "—"],
    ["Згода", lead.consentAt ? `${fmtDate(lead.consentAt)}, версія ${lead.consentVersion}` : "—"],
    ["Створено", fmtDate(lead.createdAt)],
  ];

  return (
    <AdminShell user={user} title={`Заявка ${lead.leadNumber}`} actions={<Link className="adm-link" href="/admin/leads">← До списку</Link>}>
      {lead.anonymizedAt && <p className="adm-error">Персональні дані видалено {fmtDate(lead.anonymizedAt)} (RODO).</p>}
      <div className="adm-cols">
        <section className="adm-panel">
          <h2>Дані</h2>
          <dl className="adm-dl">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
        <div>
          <section className="adm-panel">
            <h2>Обробка</h2>
            <form action={updateLead} className="adm-form">
              <input type="hidden" name="id" value={lead.id} />
              <label>Статус
                <select name="status" defaultValue={lead.status}>
                  {LEAD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </label>
              <label>Відповідальний менеджер
                <select name="managerId" defaultValue={lead.managerId ?? ""}>
                  <option value="">— не призначено —</option>
                  {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
              <label>Коментар до історії<textarea name="note" rows={3} maxLength={2000} /></label>
              <button className="adm-btn" disabled={Boolean(lead.anonymizedAt)}>Зберегти</button>
            </form>
          </section>
          <section className="adm-panel">
            <h2>Історія</h2>
            <ol className="adm-history">
              {history.map(({ h, by }) => (
                <li key={h.id}>
                  <b>{h.fromStatus ? `${STATUS_LABEL[h.fromStatus] ?? h.fromStatus} → ` : ""}{STATUS_LABEL[h.toStatus] ?? h.toStatus}</b>
                  <small> {fmtDate(h.createdAt)}{by ? `, ${by}` : ""}</small>
                  {h.note && <p>{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
          <section className="adm-panel">
            <h2>Синхронізація</h2>
            <ul className="adm-kv">{syncs.map((s) => <li key={s.id}><span>{s.destination}</span><b className={`sync-${s.status}`}>{s.status}{s.attempts ? `, спроб ${s.attempts}` : ""}</b></li>)}</ul>
          </section>
          {chat.length > 0 && (
            <section className="adm-panel">
              <h2>Розмова з AI</h2>
              <div className="adm-chat">{chat.map((m) => <p key={m.id} className={`m-${m.senderType}`}>{m.messageText}</p>)}</div>
            </section>
          )}
          {user.role === "admin" && !lead.anonymizedAt && (
            <section className="adm-panel adm-danger">
              <h2>RODO: видалити персональні дані</h2>
              <p className="adm-muted">Ім’я, телефон, email, коментар і розмова з AI видаляються назавжди. Номер і статистика лишаються.</p>
              <form action={anonymizeLead}><input type="hidden" name="id" value={lead.id} /><button className="adm-btn adm-btn-danger">Видалити дані</button></form>
            </section>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
