import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { toggleKnowledge } from "../actions";
import { AdminShell, fmtDate } from "../AdminNav";

export const dynamic = "force-dynamic";
const LANGS = ["pl", "uk", "ru", "en"] as const;

export default async function KnowledgePage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const user = await requireAdmin("admin");
  const { lang: l } = await searchParams;
  const lang = (LANGS as readonly string[]).includes(l ?? "") ? l! : "pl";
  const kb = schema.knowledgeBase;
  const rows = await db().select().from(kb).where(eq(kb.language, lang)).orderBy(asc(kb.category), asc(kb.title));
  return (
    <AdminShell user={user} title="База знань AI" actions={<Link className="adm-btn" href={`/admin/knowledge/new?lang=${lang}`}>Додати запис</Link>}>
      <p className="adm-muted">AI відповідає лише з активних записів своєї мови. Ціни, умови й вимоги додавайте тільки після підтвердження. Вимкнути AI повністю: змінна AI_ENABLED=0.</p>
      <nav className="adm-tabs">{LANGS.map((x) => <Link key={x} href={`/admin/knowledge?lang=${x}`} aria-current={x === lang ? "page" : undefined}>{x.toUpperCase()}</Link>)}</nav>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Категорія</th><th>Назва</th><th>Версія</th><th>Оновлено</th><th>Стан</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.active ? "" : "adm-dim"}>
                <td>{r.category}</td>
                <td><Link href={`/admin/knowledge/${r.id}`}>{r.title}</Link></td>
                <td>{r.version}</td><td>{fmtDate(r.updatedAt)}</td><td>{r.active ? "активний" : "вимкнено"}</td>
                <td><form action={toggleKnowledge}><input type="hidden" name="id" value={r.id} /><button className="adm-link">{r.active ? "Вимкнути" : "Увімкнути"}</button></form></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="adm-muted">Записів немає. Запустіть npm run db:seed.</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
