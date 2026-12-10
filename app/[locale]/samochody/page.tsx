import { CarCatalog } from "@/components/CarCatalog";
import { FormSection, PageHero } from "@/components/ui";
import { getCars } from "@/lib/cars";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/samochody">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "cars", t.cars.metaTitle, t.cars.metaDesc);
}

export default async function CarsPage({ params }: PageProps<"/[locale]/samochody">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const cars = await getCars();
  return (
    <>
      <PageHero kicker={t.cars.kicker} title={t.cars.title} lead={t.cars.lead} />
      <section className="section section-tight">
        <div className="wrap">
          <h2 className="sr-only">{t.cars.title}</h2>
          <CarCatalog cars={cars} t={t} locale={locale} />
        </div>
      </section>
      <FormSection locale={locale} t={t} title={t.cars.formTitle} kind="rental" models={cars.filter((c) => c.status !== "rented").map((c) => `${c.brand} ${c.model}`)} />
    </>
  );
}
