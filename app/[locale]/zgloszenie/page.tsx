import { LeadForm, type LeadKind } from "@/components/LeadForm";
import { ContactLinks } from "@/components/ui";
import { getCars } from "@/lib/cars";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/zgloszenie">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "apply", t.apply.metaTitle, t.apply.metaDesc);
}

export default async function ApplyPage({ params, searchParams }: PageProps<"/[locale]/zgloszenie">) {
  const locale = (await params).locale as Locale;
  const sp = await searchParams;
  const t = getDict(locale);
  const kind: LeadKind = sp.kind === "rental" || sp.kind === "partner" ? sp.kind : "recruit";
  const car = typeof sp.car === "string" ? sp.car.slice(0, 120) : undefined;
  const vs = sp.vehicle === "own" || sp.vehicle === "rent" || sp.vehicle === "working" ? sp.vehicle : undefined;
  const models = kind === "rental" ? (await getCars()).filter((c) => c.status !== "rented").map((c) => `${c.brand} ${c.model}`) : [];
  if (car && !models.includes(car)) models.unshift(car);
  return (
    <section className="section apply-page">
      <div className="wrap split">
        <div>
          <p className="kicker">{t.apply.kicker}</p>
          <h1>{t.apply.title}</h1>
          <p className="lead">{t.apply.lead}</p>
          {car && <p className="car-pick">{car}</p>}
          <ContactLinks t={t} />
        </div>
        <div className="form-card">
          <LeadForm locale={locale} t={t} kind={kind} model={car} models={models} vehicleStatus={vs} cities={site.cities} />
        </div>
      </div>
    </section>
  );
}
