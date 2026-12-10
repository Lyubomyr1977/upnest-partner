"use client";

import { useMemo, useState } from "react";
import type { Car } from "@/content/cars";
import type { Dict, Locale } from "@/lib/i18n";
import { CarCard } from "./CarCard";

export function CarCatalog({ cars, t, locale }: { cars: Car[]; t: Dict; locale: Locale }) {
  const f = t.cars.filters;
  const [model, setModel] = useState("");
  const [body, setBody] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("");

  const uniq = (xs: string[]) => [...new Set(xs)].sort();
  const models = uniq(cars.map((c) => `${c.brand} ${c.model}`));
  const bodies = uniq(cars.map((c) => c.body));
  const cities = uniq(cars.map((c) => c.city));
  const statuses = uniq(cars.map((c) => c.status));

  const list = useMemo(
    () =>
      cars.filter(
        (c) =>
          (!model || `${c.brand} ${c.model}` === model) &&
          (!body || c.body === body) &&
          (!city || c.city === city) &&
          (!status || c.status === status),
      ).sort((a, b) => (a.status === "available" ? -1 : 0) - (b.status === "available" ? -1 : 0)),
    [cars, model, body, city, status],
  );

  const sel = (label: string, value: string, set: (v: string) => void, opts: [string, string][]) => (
    <div className="field">
      <label>
        {label}
        <select value={value} onChange={(e) => set(e.target.value)}>
          <option value="">{f.all}</option>
          {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
    </div>
  );

  return (
    <div>
      <div className="filters" role="search">
        {sel(f.model, model, setModel, models.map((m) => [m, m]))}
        {sel(f.body, body, setBody, bodies.map((b) => [b, t.car.bodies[b as Car["body"]] ?? b]))}
        {sel(f.city, city, setCity, cities.map((c) => [c, c]))}
        {sel(f.status, status, setStatus, statuses.map((s) => [s, t.car.status[s as Car["status"]] ?? s]))}
        <button type="button" className="btn btn-ghost btn-sm filters-reset"
          onClick={() => { setModel(""); setBody(""); setCity(""); setStatus(""); }}>
          {f.reset}
        </button>
      </div>
      <p className="muted count" aria-live="polite">{t.cars.count}: {list.length}</p>
      {list.length ? (
        <div className="car-grid">
          {list.map((c) => <CarCard key={c.id} car={c} t={t} locale={locale} detailed />)}
        </div>
      ) : (
        <p className="empty">{f.reset ? t.cars.empty : ""}</p>
      )}
    </div>
  );
}
