import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/session";
import { db, schema } from "@/lib/database";
import { saveVehicle } from "../../actions";
import { AdminShell } from "../../AdminNav";

export const dynamic = "force-dynamic";
const { vehicles, vehicleImages, cities } = schema;

const opts = {
  engine: ["hybrid", "petrol", "lpg", "diesel", "electric"],
  transmission: ["automatic", "manual"],
  bodyType: ["sedan", "estate", "hatchback", "suv", "van"],
  availabilityStatus: ["available", "reserved", "rented"],
};

export default async function VehicleEdit({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin("admin");
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = db();
  const v = isNew ? undefined : await d.query.vehicles.findFirst({ where: eq(vehicles.id, id) });
  if (!isNew && !v) notFound();
  const [cityList, images] = await Promise.all([
    d.select({ id: cities.id, name: cities.name }).from(cities).orderBy(asc(cities.name)),
    v ? d.select().from(vehicleImages).where(eq(vehicleImages.vehicleId, v.id)).orderBy(asc(vehicleImages.sortOrder)) : [],
  ]);
  const sel = (name: keyof typeof opts, value?: string) => (
    <select name={name} defaultValue={value ?? opts[name][0]}>{opts[name].map((o) => <option key={o}>{o}</option>)}</select>
  );

  return (
    <AdminShell user={user} title={isNew ? "Нове авто" : `${v!.brand} ${v!.model}`} actions={<Link className="adm-link" href="/admin/vehicles">← До списку</Link>}>
      <form action={saveVehicle} className="adm-form adm-grid">
        <input type="hidden" name="id" value={v?.id ?? ""} />
        <label>Марка<input name="brand" defaultValue={v?.brand} required maxLength={60} /></label>
        <label>Модель<input name="model" defaultValue={v?.model} required maxLength={80} /></label>
        <label>Рік<input name="year" type="number" min={1990} max={2100} defaultValue={v?.year ?? new Date().getFullYear()} required /></label>
        <label>Двигун{sel("engine", v?.engine)}</label>
        <label>Коробка{sel("transmission", v?.transmission)}</label>
        <label>Кузов{sel("bodyType", v?.bodyType)}</label>
        <label>Місто
          <select name="cityId" defaultValue={v?.cityId ?? ""}><option value="">—</option>{cityList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <label>Наявність{sel("availabilityStatus", v?.availabilityStatus)}</label>
        <label>Ціна оренди, PLN (порожньо = за запитом)<input name="rentalPrice" type="number" min={0} defaultValue={v?.rentalPrice ?? ""} /></label>
        <label>Період ціни (напр. тиждень)<input name="rentalPeriod" defaultValue={v?.rentalPeriod ?? ""} maxLength={40} /></label>
        <label>Застава, PLN<input name="deposit" type="number" min={0} defaultValue={v?.deposit ?? ""} /></label>
        <label className="wide">Додаткові платежі<textarea name="extraFees" rows={2} defaultValue={v?.extraFees ?? ""} /></label>
        <label className="wide">Умови оренди<textarea name="terms" rows={3} defaultValue={v?.terms ?? ""} /></label>
        <label className="wide">Опис<textarea name="description" rows={3} defaultValue={v?.description ?? ""} /></label>
        <label className="wide">Фото: посилання https:// або /cars/файл.jpg, кожне з нового рядка
          <textarea name="images" rows={4} defaultValue={images.map((i) => i.imageUrl).join("\n")} />
        </label>
        <p className="wide adm-muted">Ціни й умови з’являться на сайті одразу після збереження. Вносьте лише підтверджені NZT Cars дані.</p>
        <button className="adm-btn">Зберегти</button>
      </form>
    </AdminShell>
  );
}
