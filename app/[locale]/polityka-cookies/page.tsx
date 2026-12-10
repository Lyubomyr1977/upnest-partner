import { LegalPage } from "@/components/LegalPage";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/polityka-cookies">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "cookies", t.legal.cookies.metaTitle, t.legal.cookies.title);
}

export default async function Page({ params }: PageProps<"/[locale]/polityka-cookies">) {
  const t = getDict((await params).locale);
  return <LegalPage t={t} doc={t.legal.cookies} />;
}
