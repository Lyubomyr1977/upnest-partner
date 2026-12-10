import Link from "next/link";
import { CarCard } from "@/components/CarCard";
import { Faq, FeatureGrid, FormSection, JsonLd, RouteCard, Section, Steps, faqJsonLd } from "@/components/ui";
import { getCars } from "@/lib/cars";
import { getDict, href, type Locale, type RouteKey } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "home", t.meta.homeTitle, t.meta.homeDesc);
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale: l } = await params;
  const locale = l as Locale;
  const t = getDict(locale);
  const h = t.home;
  const cars = (await getCars()).filter((c) => c.status === "available").slice(0, 3);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, email: site.email, areaServed: "Warszawa" }} />
      <JsonLd data={faqJsonLd(t.faq.items.slice(0, 5))} />

      {/* Block 1 — Hero. Background photo: set site.images.hero (driver / car in the city). */}
      <section className={`hero ${site.images.hero ? "has-photo" : ""}`}
        style={site.images.hero ? { backgroundImage: `url(${site.images.hero})` } : undefined}>
        <div className="hero-lights" aria-hidden="true" />
        <div className="wrap hero-inner">
          <p className="kicker">{h.kicker}</p>
          <h1>{h.title}</h1>
          <p className="lead">{h.lead}</p>
          <div className="actions">
            <Link href={href(locale, "own")} className="btn btn-primary btn-lg">{t.cta.ownCar}</Link>
            <Link href={href(locale, "cars")} className="btn btn-outline btn-lg">{t.cta.needCar}</Link>
          </div>
          <Link href="#zgloszenie" className="text-link hero-apply">{t.cta.apply} →</Link>
        </div>
      </section>

      {/* Block 2 — Directions */}
      <Section title={h.directionsTitle}>
        <div className="grid grid-3">
          {h.directions.map((d) => (
            <RouteCard key={d.title} locale={locale} route={d.route as RouteKey} title={d.title} text={d.text} more={t.cta.more} />
          ))}
        </div>
      </Section>

      {/* Block 3 — Benefits (no financial claims until terms are confirmed) */}
      <Section title={h.benefitsTitle} tone="raised">
        <FeatureGrid items={h.benefits} />
      </Section>

      {/* Block 4 — Steps */}
      <Section title={h.stepsTitle}>
        <Steps steps={h.steps} />
      </Section>

      {/* Block 5 — Cars from NZT Cars */}
      <Section title={h.carsTitle} lead={h.carsLead} tone="raised">
        <div className="car-grid">
          {cars.map((c) => <CarCard key={c.id} car={c} t={t} locale={locale} />)}
        </div>
        <p className="center-cta"><Link href={href(locale, "cars")} className="btn btn-outline">{t.cta.allCars}</Link></p>
      </Section>

      {/* Block 6 — Reviews: rendered only when real reviews exist (content/reviews.ts). */}

      {/* Block 7 — FAQ */}
      <Section title={h.faqTitle}>
        <Faq items={t.faq.items.slice(0, 5)} />
      </Section>

      {/* Block 8 — Final CTA + form */}
      <FormSection locale={locale} t={t} title={h.finalTitle} lead={h.finalLead} kind="recruit" />
    </>
  );
}
