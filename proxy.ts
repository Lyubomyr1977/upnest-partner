import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, internalPath, isLocale, keyFromSlug, href, routes, type Locale } from "@/lib/i18n";

const accept: Record<string, Locale> = { pl: "pl", uk: "uk", ua: "uk", ru: "ru", en: "en" };

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // "/" -> saved language, else browser language, else Polish.
  if (pathname === "/") {
    const saved = req.cookies.get(LOCALE_COOKIE)?.value;
    const fromHeader = (req.headers.get("accept-language") || "")
      .split(",")
      .map((p) => accept[p.split(";")[0].trim().slice(0, 2).toLowerCase()])
      .find(Boolean);
    const loc = saved && isLocale(saved) ? saved : fromHeader || "pl";
    return NextResponse.redirect(new URL(`/${loc}`, req.url));
  }

  const [, loc, first = ""] = pathname.split("/");
  // Old /ua/... links -> /uk/...
  if (loc === "ua") return NextResponse.redirect(new URL(pathname.replace(/^\/ua/, "/uk"), req.url), 308);
  if (!isLocale(loc)) return NextResponse.next();

  // English pages use English slugs: /en/praca-taxi -> /en/taxi-jobs.
  if (loc === "en" && first) {
    const plKey = (Object.keys(routes) as (keyof typeof routes)[]).find((k) => routes[k] === first);
    if (plKey && !keyFromSlug("en", first)) {
      const url = req.nextUrl.clone();
      url.pathname = pathname.replace(`/en/${first}`, href("en", plKey));
      return NextResponse.redirect(url, 308);
    }
  }

  const rewrite = internalPath(pathname);
  const res = rewrite ? NextResponse.rewrite(new URL(rewrite + req.nextUrl.search, req.url)) : NextResponse.next();
  // Remember the language the visitor uses.
  if (req.cookies.get(LOCALE_COOKIE)?.value !== loc) {
    res.cookies.set(LOCALE_COOKIE, loc, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return res;
}

export const config = { matcher: ["/((?!api|admin|_next|.*\\..*).*)"] };
