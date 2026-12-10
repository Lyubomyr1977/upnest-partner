import type { Metadata } from "next";
import { href, locales, type Locale, type RouteKey } from "./i18n";
import { site } from "./site";

export function pageMeta(locale: Locale, route: RouteKey, title: string, description: string): Metadata {
  const url = (l: Locale) => `${site.url}${href(l, route)}`;
  const languages = Object.fromEntries(locales.map((l) => [l, url(l)]));
  return {
    title,
    description,
    alternates: { canonical: url(locale), languages: { ...languages, "x-default": url("pl") } },
    openGraph: { title, description, url: url(locale), siteName: site.name, locale, type: "website" },
  };
}
