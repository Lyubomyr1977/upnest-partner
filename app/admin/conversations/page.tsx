import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { AdminShell, fmtDate } from "../AdminNav";

export const dynamic = "force-dynamic";
const { conversations, messages, leads } = schema;

export default async function ConversationsPage({ searchParams }: { searchParams: Promise<{ needs?: string }> }) {
  const user = await requireAdmin();
  const { needs } = await searchParams;
  const d = db();
  const [rows, unanswered] = await Promise.all([
    d.select({
      c: conversations, leadNumber: leads.leadNumber,
      count: sql<number>`(select count(*)::int from ${messages} m where m.conversation_id = ${conversations.id})`,
    })
      .from(conversations)
      .leftJoin(leads, eq(leads.id, conversations.leadId))
      .where(needs ? eq(conversations.needsManager, true) : undefined)
      .orderBy(desc(conversations.startedAt))
      .limit(200),
    d.select({ id: messages.id, text: messages.messageText, at: messages.createdAt, conv: messages.conversationId })
      .from(messages).where(and(eq(messages.unanswered, true), eq(messages.senderType, "user")))
      .orderBy(desc(messages.createdAt)).limit(30),
  ]);
  return (
    <AdminShell user={user} title="AI-розмови">
      <nav className="adm-tabs">
        <Link href="/admin/conversations" aria-current={!needs ? "page" : undefined}>Усі</Link>
        <Link href="/admin/conversations?needs=1" aria-current={needs ? "page" : undefined}>Потрібен менеджер</Link>
      </nav>
      <div className="adm-cols">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Початок</th><th>Мова</th><th>Повідомлень</th><th>Заявка</th><th>Менеджер</th></tr></thead>
            <tbody>
              {rows.map(({ c, leadNumber, count }) => (
                <tr key={c.id}>
                  <td><Link href={`/admin/conversations/${c.id}`}>{fmtDate(c.startedAt)}</Link></td>
                  <td>{c.language.toUpperCase()}</td><td>{count}</td>
                  <td>{leadNumber ? <Link href={`/admin/leads/${c.leadId}`}>{leadNumber}</Link> : "—"}</td>
                  <td>{c.needsManager ? <span className="adm-badge s-NEW">потрібен</span> : "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="adm-muted">Розмов немає.</td></tr>}
            </tbody>
          </table>
        </div>
        <section className="adm-panel">
          <h2>Питання без відповіді</h2>
          <p className="adm-muted">Додайте відповіді на часті з них у базу знань.</p>
          <ul className="adm-history">{unanswered.map((m) => <li key={m.id}><Link href={`/admin/conversations/${m.conv}`}>{m.text}</Link><small> {fmtDate(m.at)}</small></li>)}</ul>
        </section>
      </div>
    </AdminShell>
  );
}
