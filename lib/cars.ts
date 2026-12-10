import { asc, eq } from "drizzle-orm";
import { sampleCars, type Car } from "@/content/cars";
import { db, hasDatabase, schema } from "@/lib/database";

/** Cars managed in the admin panel (PostgreSQL). */
async function carsFromDb(): Promise<Car[]> {
  const { vehicles, vehicleImages, cities } = schema;
  const rows = await db()
    .select({ v: vehicles, city: cities.name })
    .from(vehicles)
    .leftJoin(cities, eq(vehicles.cityId, cities.id))
    .where(eq(vehicles.active, true))
    .orderBy(asc(vehicles.brand), asc(vehicles.model));
  const imgs = await db().select().from(vehicleImages).orderBy(asc(vehicleImages.sortOrder));
  return rows.map(({ v, city }) => ({
    id: v.id,
    brand: v.brand,
    model: v.model,
    year: v.year,
    body: v.bodyType as Car["body"],
    engine: v.engine as Car["engine"],
    gearbox: v.transmission as Car["gearbox"],
    price: v.rentalPrice,
    period: v.rentalPeriod ?? "",
    deposit: v.deposit,
    extra: v.extraFees ?? "",
    terms: v.terms ?? "",
    status: v.availabilityStatus as Car["status"],
    city: city ?? "Warszawa",
    photos: imgs.filter((i) => i.vehicleId === v.id).map((i) => i.imageUrl),
  }));
}

/**
 * Car catalog source.
 * Order: PostgreSQL (admin panel) -> CARS_CSV_URL -> stand-in list.
 * If CARS_CSV_URL is set (a Google Sheet published to the web as CSV), cars are read from it
 * and refreshed every 5 minutes, so the catalog changes without code edits.
 * Expected header row (column order free):
 * id,brand,model,year,body,engine,gearbox,price,period,deposit,extra,terms,status,city,photos
 * photos: several URLs separated by "|".
 */
export async function getCars(): Promise<Car[]> {
  if (hasDatabase()) {
    try {
      const cars = await carsFromDb();
      if (cars.length) return cars;
    } catch (e) {
      console.error("[cars] database read failed", e);
    }
  }
  const url = process.env.CARS_CSV_URL;
  // Stand-in cars are for development only; production shows real cars or an empty catalog.
  const fallback = process.env.NODE_ENV !== "production" || process.env.SHOW_SAMPLE_CARS === "1" ? sampleCars : [];
  if (!url) return fallback;
  try {
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = parseCsv(await res.text());
    const [head, ...body] = rows;
    const idx = (k: string) => head.findIndex((h) => h.trim().toLowerCase() === k);
    const get = (r: string[], k: string) => (idx(k) >= 0 ? (r[idx(k)] ?? "").trim() : "");
    const num = (v: string) => (v && !Number.isNaN(Number(v.replace(",", "."))) ? Number(v.replace(",", ".")) : null);
    return body
      .filter((r) => get(r, "brand"))
      .map((r, i) => ({
        id: get(r, "id") || `car-${i}`,
        brand: get(r, "brand"),
        model: get(r, "model"),
        year: Number(get(r, "year")) || 0,
        body: (get(r, "body") || "sedan") as Car["body"],
        engine: (get(r, "engine") || "petrol") as Car["engine"],
        gearbox: (get(r, "gearbox") || "automatic") as Car["gearbox"],
        price: num(get(r, "price")),
        period: get(r, "period"),
        deposit: num(get(r, "deposit")),
        extra: get(r, "extra"),
        terms: get(r, "terms"),
        status: (get(r, "status") || "available") as Car["status"],
        city: get(r, "city") || "Warszawa",
        photos: get(r, "photos").split("|").map((s) => s.trim()).filter(Boolean),
      }));
  } catch (e) {
    console.error("[cars] CSV load failed", e);
    return fallback;
  }
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
