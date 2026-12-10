import type { MetadataRoute } from "next";
import { href, locales, routes, type RouteKey } from "@/lib/i18n";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const keys = (Object.keys(routes) as RouteKey[]).filter((k) => k !== "thanks");
  return keys.flatMap((k) =>
    locales.map((l) => ({
      url: `${site.url}${href(l, k)}`,
      changeFrequency: k === "cars" || k === "blog" ? ("daily" as const) : ("monthly" as const),
      priority: k === "home" ? 1 : k === "taxi" ? 0.9 : 0.7,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${site.url}${href(x, k)}`])) },
    })),
  );
}
