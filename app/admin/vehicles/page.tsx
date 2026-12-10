import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { toggleVehicle } from "../actions";
import { AdminShell } from "../AdminNav";

export const dynamic = "force-dynamic";
const { vehicles, cities } = schema;

export default async function VehiclesPage() {
  const user = await requireAdmin("admin");
  const rows = await db().select({ v: vehicles, city: cities.name }).from(vehicles).leftJoin(cities, eq(cities.id, vehicles.cityId)).orderBy(asc(vehicles.brand), asc(vehicles.model));
  return (
    <AdminShell user={user} title="Автомобілі" actions={<Link className="adm-btn" href="/admin/vehicles/new">Додати авто</Link>}>
      <p className="adm-muted">Поки таблиця порожня, каталог на сайті бере авто з CSV (CARS_CSV_URL) або показує демо-авто лише в розробці.</p>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Авто</th><th>Рік</th><th>Двигун</th><th>Місто</th><th>Ціна</th><th>Статус</th><th>На сайті</th><th /></tr></thead>
          <tbody>
            {rows.map(({ v, city }) => (
              <tr key={v.id} className={v.active ? "" : "adm-dim"}>
                <td><Link href={`/admin/vehicles/${v.id}`}>{v.brand} {v.model}</Link></td>
                <td>{v.year}</td><td>{v.engine}</td><td>{city ?? "—"}</td>
                <td>{v.rentalPrice != null ? `${v.rentalPrice} PLN${v.rentalPeriod ? ` / ${v.rentalPeriod}` : ""}` : "за запитом"}</td>
                <td>{v.availabilityStatus}</td>
                <td>{v.active ? "так" : "приховано"}</td>
                <td><form action={toggleVehicle}><input type="hidden" name="id" value={v.id} /><button className="adm-link">{v.active ? "Приховати" : "Показати"}</button></form></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="adm-muted">Авто ще не додано.</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
