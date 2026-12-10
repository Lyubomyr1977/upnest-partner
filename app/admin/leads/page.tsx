import Link from "next/link";
import { count } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { LEAD_STATUSES } from "@/lib/database/schema";
import { AdminShell, STATUS_LABEL, TYPE_LABEL, fmtDate } from "../AdminNav";
import { leadRows, leadWhere, type LeadFilters } from "./query";

export const dynamic = "force-dynamic";
const PER_PAGE = 50;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<LeadFilters> }) {
  const user = await requireAdmin();
  const f = await searchParams;
  const page = Math.max(1, Number(f.page) || 1);
  const [rows, [{ n: total }]] = await Promise.all([
    leadRows(f, PER_PAGE, (page - 1) * PER_PAGE),
    db().select({ n: count() }).from(schema.leads).where(leadWhere(f)),
  ]);
  const qs = (extra: Record<string, string>) => new URLSearchParams({ ...(f as Record<string, string>), ...extra }).toString();

  return (
    <AdminShell user={user} title="Заявки" actions={<a className="adm-btn adm-btn-ghost" href={`/admin/leads/export?${qs({})}`}>Експорт CSV</a>}>
      <form className="adm-filters">
        <input name="q" defaultValue={f.q} placeholder="Номер, ім’я, телефон, email" />
        <select name="status" defaultValue={f.status ?? ""}>
          <option value="">Усі статуси</option>
          {LEAD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select name="type" defaultValue={f.type ?? ""}>
          <option value="">Усі типи</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="source" defaultValue={f.source ?? ""}>
          <option value="">Усі джерела</option>
          {["site", "ai", "ads", "manual"].map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="date" name="from" defaultValue={f.from} aria-label="Від" />
        <input type="date" name="to" defaultValue={f.to} aria-label="До" />
        <button className="adm-btn">Фільтр</button>
        <Link href="/admin/leads" className="adm-link">Скинути</Link>
      </form>
      <p className="adm-muted">Знайдено: {total}</p>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Номер</th><th>Дата</th><th>Ім’я</th><th>Телефон</th><th>Тип</th><th>Місто</th><th>Мова</th><th>Джерело</th><th>Менеджер</th><th>Статус</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/leads/${r.id}`}>{r.leadNumber}</Link></td>
                <td>{fmtDate(r.createdAt)}</td>
                <td>{r.firstName}</td>
                <td><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a></td>
                <td>{TYPE_LABEL[r.leadType] ?? r.leadType}</td>
                <td>{r.cityName ?? "—"}</td>
                <td>{r.language.toUpperCase()}</td>
                <td>{r.source}{r.utmSource ? ` · ${r.utmSource}` : ""}</td>
                <td>{r.manager ?? "—"}</td>
                <td><span className={`adm-badge s-${r.status}`}>{STATUS_LABEL[r.status] ?? r.status}</span></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={10} className="adm-muted">Заявок немає.</td></tr>}
          </tbody>
        </table>
      </div>
      <nav className="adm-pager">
        {page > 1 && <Link href={`/admin/leads?${qs({ page: String(page - 1) })}`}>← Назад</Link>}
        {page * PER_PAGE < total && <Link href={`/admin/leads?${qs({ page: String(page + 1) })}`}>Далі →</Link>}
      </nav>
    </AdminShell>
  );
}
