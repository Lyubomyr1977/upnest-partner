import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { AdminShell, fmtDate } from "../AdminNav";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const user = await requireAdmin("admin");
  const { auditLog, users } = schema;
  const rows = await db().select({ a: auditLog, who: users.name }).from(auditLog).leftJoin(users, eq(users.id, auditLog.userId)).orderBy(desc(auditLog.createdAt)).limit(300);
  return (
    <AdminShell user={user} title="Журнал дій">
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Час</th><th>Хто</th><th>Дія</th><th>Об’єкт</th><th>Деталі</th></tr></thead>
          <tbody>
            {rows.map(({ a, who }) => (
              <tr key={a.id}><td>{fmtDate(a.createdAt)}</td><td>{who ?? "—"}</td><td>{a.action}</td><td>{a.entityType ?? "—"}</td><td className="adm-err-text">{a.details ?? ""}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
