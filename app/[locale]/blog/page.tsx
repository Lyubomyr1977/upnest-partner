import Link from "next/link";
import { PageHero } from "@/components/ui";
import { publishedPosts } from "@/content/posts";
import { getDict, href, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata({ params }: PageProps<"/[locale]/blog">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "blog", t.blog.metaTitle, t.blog.metaDesc);
}

export default async function BlogPage({ params }: PageProps<"/[locale]/blog">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const b = t.blog;
  const list = publishedPosts(locale);
  return (
    <>
      <PageHero kicker={b.kicker} title={b.title} lead={b.lead} />
      <section className="section section-tight">
        <div className="wrap">
          <h2 className="sr-only">{b.title}</h2>
          <ul className="chips" aria-label="Categories">
            {b.categories.map((c) => <li key={c}>{c}</li>)}
          </ul>
          {list.length ? (
            <div className="grid grid-3">
              {list.map((p) => (
                <Link key={p.slug} href={`${href(locale, "blog")}/${p.slug}`} className="card card-link post-card">
                  <p className="kicker">{b.categories[p.category]}</p>
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  <span className="more">{b.read} →</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-card">
              <p>{b.empty}</p>
              <Link href={href(locale, "taxi")} className="btn btn-outline">{t.nav.taxi}</Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
