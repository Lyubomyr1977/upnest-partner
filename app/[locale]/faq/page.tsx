import { Faq, FormSection, JsonLd, PageHero, faqJsonLd } from "@/components/ui";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/faq">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "faq", t.faq.metaTitle, t.faq.metaDesc);
}

export default async function FaqPage({ params }: PageProps<"/[locale]/faq">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  return (
    <>
      <JsonLd data={faqJsonLd(t.faq.items)} />
      <PageHero kicker={t.faq.kicker} title={t.faq.title} lead={t.home.finalLead} />
      <section className="section section-tight">
        <div className="wrap narrow">
          <h2 className="sr-only">{t.faq.title}</h2>
          <Faq items={t.faq.items} />
        </div>
      </section>
      <FormSection locale={locale} t={t} title={t.home.finalTitle} kind="recruit" />
    </>
  );
}
