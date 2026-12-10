import Link from "next/link";
import { FeatureGrid, FormSection, PageHero, Section } from "@/components/ui";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/partnerzy">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "partners", t.partners.metaTitle, t.partners.metaDesc);
}

export default async function PartnersPage({ params }: PageProps<"/[locale]/partnerzy">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const p = t.partners;
  return (
    <>
      <PageHero kicker={p.kicker} title={p.title} lead={p.lead}>
        <Link href="#partner-form" className="btn btn-primary btn-lg">{t.cta.partner}</Link>
      </PageHero>
      <Section title={p.areasTitle}>
        <FeatureGrid items={p.areas} cols={2} />
      </Section>
      <Section title={p.modelTitle} tone="raised">
        <p className="statement">{p.modelText}</p>
      </Section>
      <FormSection locale={locale} t={t} title={p.formTitle} lead={p.lead} kind="partner" id="partner-form" />
    </>
  );
}
