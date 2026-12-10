import Link from "next/link";
import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { LEAD_STATUSES } from "@/lib/database/schema";
import { AdminShell, STATUS_LABEL, TYPE_LABEL } from "./AdminNav";

export const dynamic = "force-dynamic";
const { leads, syncLogs, conversations, messages } = schema;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ forbidden?: string }> }) {
  const user = await requireAdmin();
  const { forbidden } = await searchParams;
  const d = db();
  const dayAgo = new Date(Date.now() - 864e5);
  const weekAgo = new Date(Date.now() - 7 * 864e5);

  const [byStatus, byType, bySource, [today], [week], [failed], [handoff], [unanswered]] = await Promise.all([
    d.select({ k: leads.status, n: count() }).from(leads).groupBy(leads.status),
    d.select({ k: leads.leadType, n: count() }).from(leads).where(gte(leads.createdAt, weekAgo)).groupBy(leads.leadType),
    d.select({ k: leads.source, n: count() }).from(leads).where(gte(leads.createdAt, weekAgo)).groupBy(leads.source),
    d.select({ n: count() }).from(leads).where(gte(leads.createdAt, dayAgo)),
    d.select({ n: count() }).from(leads).where(gte(leads.createdAt, weekAgo)),
    d.select({ n: count() }).from(syncLogs).where(inArray(syncLogs.status, ["failed"])),
    d.select({ n: count() }).from(conversations).where(eq(conversations.needsManager, true)),
    d.select({ n: count() }).from(messages).where(and(eq(messages.unanswered, true), gte(messages.createdAt, weekAgo))),
  ]);
  const status = Object.fromEntries(byStatus.map((r) => [r.k, r.n]));
  const [utm] = await d.select({ n: count() }).from(leads).where(and(gte(leads.createdAt, weekAgo), sql`${leads.utmSource} is not null`));

  return (
    <AdminShell user={user} title="Огляд">
      {forbidden && <p className="adm-error">Цей розділ доступний лише адміністратору.</p>}
      <div className="adm-stats">
        <Stat label="Заявки за 24 год" value={today.n} />
        <Stat label="Заявки за 7 днів" value={week.n} />
        <Stat label="Нові, не оброблені" value={status.NEW ?? 0} href="/admin/leads?status=NEW" />
        <Stat label="Помилки синхронізації" value={failed.n} href="/admin/sync" warn={failed.n > 0} />
        <Stat label="AI просить менеджера" value={handoff.n} href="/admin/conversations?needs=1" warn={handoff.n > 0} />
        <Stat label="AI без відповіді (7 днів)" value={unanswered.n} href="/admin/conversations" />
      </div>
      <section className="adm-panel">
        <h2>Воронка</h2>
        <div className="adm-funnel">
          {LEAD_STATUSES.map((s) => (
            <Link key={s} href={`/admin/leads?status=${s}`} className="adm-funnel-step">
              <strong>{status[s] ?? 0}</strong><span>{STATUS_LABEL[s]}</span>
            </Link>
          ))}
        </div>
      </section>
      <div className="adm-cols">
        <section className="adm-panel">
          <h2>Тип заявок, 7 днів</h2>
          <ul className="adm-kv">{byType.map((r) => <li key={r.k}><span>{TYPE_LABEL[r.k] ?? r.k}</span><b>{r.n}</b></li>)}</ul>
        </section>
        <section className="adm-panel">
          <h2>Джерела, 7 днів</h2>
          <ul className="adm-kv">
            {bySource.map((r) => <li key={r.k}><span>{r.k}</span><b>{r.n}</b></li>)}
            <li><span>з UTM-мітками</span><b>{utm.n}</b></li>
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}

function Stat({ label, value, href, warn }: { label: string; value: number; href?: string; warn?: boolean }) {
  const inner = <><strong>{value}</strong><span>{label}</span></>;
  return href ? <Link href={href} className={`adm-stat${warn ? " warn" : ""}`}>{inner}</Link> : <div className="adm-stat">{inner}</div>;
}
