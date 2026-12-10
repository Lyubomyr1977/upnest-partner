"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { href, locales, localeLabel, switchLocalePath, type Dict, type Locale } from "@/lib/i18n";

const mainNav = ["taxi", "cars", "own", "partners", "about", "contact"] as const;

export function Header({ locale, t }: { locale: Locale; t: Dict }) {
  const pathname = usePathname() || `/${locale}`;
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
  }, [open]);

  const isActive = (p: string) => (p === `/${locale}` ? pathname === p : pathname.startsWith(p));

  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href={`/${locale}`} className="logo" aria-label="UPNEST PARTNER">
          <span className="logo-mark" aria-hidden="true">U</span>
          <span className="logo-text">UPNEST <b>PARTNER</b></span>
        </Link>

        <nav className="main-nav" aria-label="Main">
          {mainNav.map((k) => (
            <Link key={k} href={href(locale, k)} className={isActive(href(locale, k)) ? "is-active" : undefined}>
              {t.nav[k]}
            </Link>
          ))}
        </nav>

        <div className="header-tools">
          <div className="lang" role="group" aria-label={t.nav.language}>
            {locales.map((l) => (
              <Link key={l} href={switchLocalePath(pathname, l)} hrefLang={l} aria-current={l === locale ? "true" : undefined}>
                {localeLabel[l]}
              </Link>
            ))}
          </div>
          <Link href={href(locale, "apply")} className="btn btn-primary btn-sm header-cta">
            {t.cta.apply}
          </Link>
          <button
            type="button"
            className="burger"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav className="wrap" aria-label="Mobile">
          {(["home", ...mainNav, "blog", "faq"] as const).map((k) => (
            <Link key={k} href={href(locale, k)}>{t.nav[k]}</Link>
          ))}
          <div className="lang lang-lg" role="group" aria-label={t.nav.language}>
            {locales.map((l) => (
              <Link key={l} href={switchLocalePath(pathname, l)} hrefLang={l} aria-current={l === locale ? "true" : undefined}>{localeLabel[l]}</Link>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
