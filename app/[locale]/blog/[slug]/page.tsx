import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { posts, publishedPosts } from "@/content/posts";
import { getDict, href, type Locale } from "@/lib/i18n";
import Link from "next/link";

export const dynamicParams = true;
export function generateStaticParams() {
  return posts.map((p) => ({ locale: p.locale, slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/blog/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = publishedPosts(locale).find((p) => p.slug === slug);
  return post ? { title: post.title, description: post.description } : {};
}

export default async function PostPage({ params }: PageProps<"/[locale]/blog/[slug]">) {
  const { locale, slug } = await params;
  const t = getDict(locale);
  const post = publishedPosts(locale).find((p) => p.slug === slug);
  if (!post) notFound();
  return (
    <article className="section prose-page">
      <div className="wrap narrow">
        <p className="kicker"><Link href={href(locale as Locale, "blog")}>{t.nav.blog}</Link> · {t.blog.categories[post.category]}</p>
        <h1>{post.title}</h1>
        <p className="lead">{post.description}</p>
        {post.body.map((para, i) => <p key={i}>{para}</p>)}
      </div>
    </article>
  );
}
