import { LegalPage } from "@/components/LegalPage";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/polityka-prywatnosci">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "privacy", t.legal.privacy.metaTitle, t.legal.privacy.title);
}

export default async function Page({ params }: PageProps<"/[locale]/polityka-prywatnosci">) {
  const t = getDict((await params).locale);
  return <LegalPage t={t} doc={t.legal.privacy} />;
}
