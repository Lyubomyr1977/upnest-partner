import { CheckList, FormSection, PageHero, Section } from "@/components/ui";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/o-nas">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "about", t.about.metaTitle, t.about.metaDesc);
}

export default async function AboutPage({ params }: PageProps<"/[locale]/o-nas">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const p = t.about;
  return (
    <>
      <PageHero kicker={p.kicker} title={p.title} lead={p.lead} />
      {/* History, team and office photos: add when the client provides them (site.images.about). */}
      <Section title={p.missionTitle}>
        <p className="statement">{p.missionText}</p>
      </Section>
      <Section title={p.areasTitle} tone="raised">
        <CheckList items={p.areas} />
      </Section>
      <Section title={p.partnerTitle}>
        <div className="partner-band">
          <span className="partner-name">{site.carPartner}</span>
          <p>{p.partnerText}</p>
        </div>
      </Section>
      <FormSection locale={locale} t={t} title={p.contactTitle} kind="recruit" />
    </>
  );
}
