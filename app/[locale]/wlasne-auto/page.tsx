import Link from "next/link";
import { CheckList, FeatureGrid, FormSection, PageHero, Platforms, Section, Steps } from "@/components/ui";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/wlasne-auto">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "own", t.own.metaTitle, t.own.metaDesc);
}

export default async function OwnCarPage({ params }: PageProps<"/[locale]/wlasne-auto">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const p = t.own;
  return (
    <>
      <PageHero kicker={p.kicker} title={p.title} lead={p.lead}>
        <Link href="#zgloszenie" className="btn btn-primary btn-lg">{p.formTitle}</Link>
      </PageHero>
      <Section title={p.termsTitle}>
        <FeatureGrid items={p.terms} />
      </Section>
      <Section title={t.taxi.platformsTitle} lead={t.taxi.platformsLead} tone="raised">
        <Platforms />
      </Section>
      <Section title={p.carReqTitle}>
        <div className="grid grid-2 align-start">
          <CheckList items={p.carReq} />
          <div>
            <h3 className="h3-spaced">{p.docsTitle}</h3>
            <CheckList items={p.docs} />
          </div>
        </div>
      </Section>
      <Section title={p.settleTitle} tone="raised">
        <div className="grid grid-2">
          <div className="card"><h3>{p.settleTitle}</h3><p>{p.settleText}</p></div>
          <div className="card"><h3>{p.supportTitle}</h3><p>{p.supportText}</p></div>
        </div>
      </Section>
      <Section title={t.taxi.processTitle}>
        <Steps steps={t.home.steps} />
      </Section>
      <FormSection locale={locale} t={t} title={p.formTitle} kind="recruit" vehicleStatus="own" />
    </>
  );
}
