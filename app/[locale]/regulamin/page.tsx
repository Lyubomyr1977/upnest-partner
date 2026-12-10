import { LegalPage } from "@/components/LegalPage";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/regulamin">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "terms", t.legal.terms.metaTitle, t.legal.terms.title);
}

export default async function Page({ params }: PageProps<"/[locale]/regulamin">) {
  const t = getDict((await params).locale);
  return <LegalPage t={t} doc={t.legal.terms} />;
}
