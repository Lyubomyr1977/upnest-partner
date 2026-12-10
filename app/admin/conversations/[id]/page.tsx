import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { closeConversation } from "../../actions";
import { AdminShell, fmtDate } from "../../AdminNav";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = db();
  const c = await d.query.conversations.findFirst({ where: eq(schema.conversations.id, id) });
  if (!c) notFound();
  const msgs = await d.select().from(schema.messages).where(eq(schema.messages.conversationId, id)).orderBy(asc(schema.messages.createdAt));
  return (
    <AdminShell user={user} title={`Розмова, ${fmtDate(c.startedAt)}`} actions={<Link className="adm-link" href="/admin/conversations">← До списку</Link>}>
      {c.leadId && <p><Link href={`/admin/leads/${c.leadId}`}>Відкрити заявку</Link></p>}
      <section className="adm-panel">
        <div className="adm-chat">
          {msgs.map((m) => <p key={m.id} className={`m-${m.senderType}${m.unanswered ? " unanswered" : ""}`}>{m.messageText}<small>{fmtDate(m.createdAt)}</small></p>)}
        </div>
      </section>
      {c.needsManager && (
        <form action={closeConversation}><input type="hidden" name="id" value={c.id} /><button className="adm-btn">Опрацьовано</button></form>
      )}
    </AdminShell>
  );
}
