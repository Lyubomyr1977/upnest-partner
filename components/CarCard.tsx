import Link from "next/link";
import type { Car } from "@/content/cars";
import { href, type Dict, type Locale } from "@/lib/i18n";

const money = (v: number | null, locale: string, fallback: string) =>
  v == null ? fallback : new Intl.NumberFormat(locale, { style: "currency", currency: "PLN", maximumFractionDigits: 0 }).format(v);

export function CarCard({ car, t, locale, detailed = false }: { car: Car; t: Dict; locale: Locale; detailed?: boolean }) {
  const c = t.car;
  const name = `${car.brand} ${car.model}`;
  const q = encodeURIComponent(name);
  return (
    <article className={`car-card status-${car.status}`}>
      <div className="car-media">
        {car.photos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={car.photos[0]} alt={name} loading="lazy" />
        ) : (
          <div className="car-type" aria-hidden="true">
            <span className="car-type-brand">{car.brand}</span>
            <span className="car-type-model">{car.model}</span>
          </div>
        )}
        <span className={`badge badge-${car.status}`}>{c.status[car.status]}</span>
      </div>
      <div className="car-body">
        <h3>{name}</h3>
        <p className="car-specs">
          {car.year} · {c.engines[car.engine]} · {c.gearboxes[car.gearbox]} · {c.bodies[car.body]}
        </p>
        <dl className="car-price">
          <div>
            <dt>{c.price}</dt>
            <dd>{money(car.price, locale, c.onRequest)}{car.price != null && car.period ? ` / ${car.period}` : ""}</dd>
          </div>
          <div>
            <dt>{c.deposit}</dt>
            <dd>{money(car.deposit, locale, c.onRequest)}</dd>
          </div>
        </dl>
        {detailed && (car.extra || car.terms) && (
          <dl className="car-more">
            {car.extra && <div><dt>{c.extra}</dt><dd>{car.extra}</dd></div>}
            {car.terms && <div><dt>{c.terms}</dt><dd>{car.terms}</dd></div>}
          </dl>
        )}
        <div className="car-actions">
          <Link href={`${href(locale, "apply")}?kind=rental&car=${q}`} className="btn btn-primary btn-sm">{t.cta.rent}</Link>
          <Link href={`${href(locale, "apply")}?kind=rental&car=${q}#ask`} className="btn btn-ghost btn-sm">{t.cta.askCar}</Link>
        </div>
      </div>
    </article>
  );
}
