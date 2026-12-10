import Link from "next/link";
import { ContactLinks } from "@/components/ui";
import { getDict, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[locale]/dziekujemy">) {
  const t = getDict((await params).locale);
  return { title: t.thanks.metaTitle, robots: { index: false } };
}

export default async function ThanksPage({ params, searchParams }: PageProps<"/[locale]/dziekujemy">) {
  const locale = (await params).locale as Locale;
  const n = (await searchParams).n;
  const number = typeof n === "string" && /^UP-\d{4}-\d{5,}$/.test(n) ? n : "";
  const t = getDict(locale);
  return (
    <section className="section thanks">
      <div className="wrap narrow">
        <span className="thanks-mark" aria-hidden="true">✓</span>
        <h1>{t.thanks.title}</h1>
        {number && <p className="lead-number">{t.form.leadNumber}: <b>{number}</b></p>}
        <p className="lead">{t.thanks.text}</p>
        <ContactLinks t={t} />
        <Link href={`/${locale}`} className="btn btn-primary">{t.thanks.back}</Link>
      </div>
    </section>
  );
}
