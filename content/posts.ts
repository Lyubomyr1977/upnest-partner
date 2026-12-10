/**
 * Blog posts. Empty until real articles are written.
 * Next step (after the full brief): move posts to a CMS with translations,
 * SEO fields and scheduled publishing.
 */
export type Post = {
  slug: string;
  locale: "pl" | "uk" | "ru" | "en";
  category: number; // index in dict.blog.categories
  title: string;
  description: string;
  date: string; // ISO; posts dated in the future stay hidden (scheduled)
  cover?: string;
  body: string[]; // paragraphs
};

export const posts: Post[] = [];

export function publishedPosts(locale: string) {
  const now = Date.now();
  return posts
    .filter((p) => p.locale === locale && Date.parse(p.date) <= now)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
