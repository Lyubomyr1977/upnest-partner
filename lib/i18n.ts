import { pl } from "@/content/dict/pl";
import { uk } from "@/content/dict/uk";
import { ru } from "@/content/dict/ru";
import { en } from "@/content/dict/en";

export const locales = ["pl", "uk", "ru", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "pl";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** UI label (the brief shows Ukrainian as "UA" in the switcher, code "uk" in URLs). */
export const localeLabel: Record<Locale, string> = { pl: "PL", uk: "UA", ru: "RU", en: "EN" };

const dicts = { pl, uk, ru, en };
export type Dict = typeof pl;

export function isLocale(v: string): v is Locale {
  return (locales as readonly string[]).includes(v);
}

export function getDict(locale: string): Dict {
  return isLocale(locale) ? dicts[locale] : dicts[defaultLocale];
}

/**
 * Internal route = folder name under app/[locale] (Polish slugs).
 * Public slug per language: PL/UK/RU keep Polish slugs (as in the brief, /uk/praca-taxi),
 * EN gets English slugs (/en/taxi-jobs). proxy.ts rewrites public -> internal.
 */
export const routes = {
  home: "",
  taxi: "praca-taxi",
  cars: "samochody",
  own: "wlasne-auto",
  partners: "partnerzy",
  about: "o-nas",
  contact: "kontakt",
  blog: "blog",
  faq: "faq",
  apply: "zgloszenie",
  privacy: "polityka-prywatnosci",
  cookies: "polityka-cookies",
  terms: "regulamin",
  thanks: "dziekujemy",
} as const;
export type RouteKey = keyof typeof routes;

const enSlugs: Record<RouteKey, string> = {
  home: "",
  taxi: "taxi-jobs",
  cars: "cars",
  own: "own-car",
  partners: "partners",
  about: "about",
  contact: "contact",
  blog: "blog",
  faq: "faq",
  apply: "apply",
  privacy: "privacy-policy",
  cookies: "cookie-policy",
  terms: "terms",
  thanks: "thank-you",
};

export function slugFor(locale: Locale, key: RouteKey): string {
  return locale === "en" ? enSlugs[key] : routes[key];
}

/** Public path of a page, e.g. href("en","taxi") -> "/en/taxi-jobs". */
export function href(locale: Locale, key: RouteKey, hash = "") {
  const s = slugFor(locale, key);
  return `/${locale}${s ? `/${s}` : ""}${hash}`;
}

/** Find route key from a public first segment in a locale. */
export function keyFromSlug(locale: Locale, slug: string): RouteKey | undefined {
  return (Object.keys(routes) as RouteKey[]).find((k) => slugFor(locale, k) === slug);
}

/** Same page in another language: "/en/taxi-jobs" -> "/pl/praca-taxi". */
export function switchLocalePath(pathname: string, to: Locale): string {
  const [, from, first = "", ...rest] = pathname.split("/");
  if (!isLocale(from)) return `/${to}`;
  const key = keyFromSlug(from, first) ?? keyFromSlug("pl", first);
  if (!key) return `/${to}`;
  const tail = rest.length ? `/${rest.join("/")}` : "";
  return `${href(to, key)}${tail}`;
}

/** Internal path for a public one (used by proxy.ts), or null if nothing to rewrite. */
export function internalPath(pathname: string): string | null {
  const [, loc, first = "", ...rest] = pathname.split("/");
  if (loc !== "en" || !first) return null;
  const key = keyFromSlug("en", first);
  if (!key || routes[key] === first) return null;
  return `/en/${routes[key]}${rest.length ? `/${rest.join("/")}` : ""}`;
}
