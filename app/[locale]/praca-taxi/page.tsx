import Link from "next/link";
import { CheckList, Faq, FormSection, JsonLd, PageHero, Platforms, Section, Steps, faqJsonLd } from "@/components/ui";
import { getDict, href, type Locale, type RouteKey } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { Icon } from "@/components/Icon";

export async function generateMetadata({ params }: PageProps<"/[locale]/praca-taxi">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "taxi", t.taxi.metaTitle, t.taxi.metaDesc);
}

export default async function TaxiPage({ params }: PageProps<"/[locale]/praca-taxi">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const p = t.taxi;
  return (
    <>
      <JsonLd data={faqJsonLd(t.faq.items)} />
      <PageHero kicker={p.kicker} title={p.title} lead={p.lead}>
        <Link href="#zgloszenie" className="btn btn-primary btn-lg">{t.cta.apply}</Link>
        <Link href={href(locale, "cars")} className="btn btn-outline btn-lg">{t.cta.needCar}</Link>
      </PageHero>

      <Section title={p.forWhoTitle}>
        <ul className="grid grid-3">
          {p.forWho.map((x) => <li key={x.title} className="card"><h3>{x.title}</h3><p>{x.text}</p></li>)}
        </ul>
      </Section>

      <Section title={p.optionsTitle} tone="raised">
        <div className="grid grid-2">
          {p.options.map((o) => (
            <Link key={o.title} href={href(locale, o.route as RouteKey)} className="card card-link option-card">
              <h3>{o.title}</h3>
              <CheckList items={o.points} />
              <span className="more">{t.cta.more} <Icon name="arrow" size={18} /></span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t.home.benefitsTitle}>
        <ul className="grid grid-3">
          {t.home.benefits.map((b) => <li key={b.title} className="card"><h3>{b.title}</h3><p>{b.text}</p></li>)}
        </ul>
      </Section>

      <Section title={p.platformsTitle} lead={p.platformsLead} tone="raised">
        <Platforms />
      </Section>

      <Section title={p.processTitle}>
        <Steps steps={t.home.steps} />
      </Section>

      <Section title={p.requirementsTitle} tone="raised">
        <div className="grid grid-2 align-start">
          <div><CheckList items={p.requirements} /></div>
          <div>
            <h3 className="h3-spaced">{p.documentsTitle}</h3>
            <CheckList items={p.documents} />
            <p className="note">{p.documentsNote}</p>
          </div>
        </div>
      </Section>

      <Section title={t.home.faqTitle}>
        <Faq items={t.faq.items} />
      </Section>

      <FormSection locale={locale} t={t} title={p.formTitle} kind="recruit" />
    </>
  );
}
