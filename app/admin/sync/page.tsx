import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { retrySync } from "../actions";
import { AdminShell, fmtDate } from "../AdminNav";

export const dynamic = "force-dynamic";
const { syncLogs, leads } = schema;

export default async function SyncPage() {
  const user = await requireAdmin();
  const rows = await db()
    .select({ s: syncLogs, leadNumber: leads.leadNumber })
    .from(syncLogs)
    .leftJoin(leads, eq(leads.id, syncLogs.entityId))
    .where(inArray(syncLogs.status, ["failed", "pending"]))
    .orderBy(desc(syncLogs.createdAt))
    .limit(200);
  return (
    <AdminShell user={user} title="Синхронізація">
      <p className="adm-muted">Тут лише невдалі й очікувані відправки в Google Sheets і Telegram. Заявки при цьому збережені в базі. Повтори йдуть автоматично (cron), кнопка повторює одразу.</p>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Заявка</th><th>Куди</th><th>Стан</th><th>Спроб</th><th>Остання спроба</th><th>Помилка</th><th /></tr></thead>
          <tbody>
            {rows.map(({ s, leadNumber }) => (
              <tr key={s.id}>
                <td>{leadNumber ? <Link href={`/admin/leads/${s.entityId}`}>{leadNumber}</Link> : s.entityType}</td>
                <td>{s.destination}</td><td className={`sync-${s.status}`}>{s.status}</td><td>{s.attempts}</td>
                <td>{fmtDate(s.lastAttemptAt)}</td><td className="adm-err-text">{s.errorMessage ?? "—"}</td>
                <td>{s.entityType === "lead" && <form action={retrySync}><input type="hidden" name="id" value={s.id} /><button className="adm-link">Повторити</button></form>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="adm-muted">Усе синхронізовано.</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
