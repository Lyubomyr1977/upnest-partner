import Link from "next/link";
import { href, type Dict, type Locale } from "@/lib/i18n";
import { site, telHref } from "@/lib/site";

export function Footer({ locale, t }: { locale: Locale; t: Dict }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Link href={`/${locale}`} className="logo">
            <span className="logo-mark" aria-hidden="true">U</span>
            <span className="logo-text">UPNEST <b>PARTNER</b></span>
          </Link>
          <p className="muted footer-about">{t.footer.about}</p>
        </div>
        <div>
          <h2 className="footer-h">{t.footer.nav}</h2>
          <ul className="footer-list">
            {(["taxi", "cars", "own", "partners", "about", "blog"] as const).map((k) => (
              <li key={k}><Link href={href(locale, k)}>{t.nav[k]}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="footer-h">{t.footer.info}</h2>
          <ul className="footer-list">
            <li><Link href={href(locale, "faq")}>{t.nav.faq}</Link></li>
            <li><Link href={href(locale, "privacy")}>{t.legal.privacy.title}</Link></li>
            <li><Link href={href(locale, "cookies")}>{t.legal.cookies.title}</Link></li>
            <li><Link href={href(locale, "terms")}>{t.legal.terms.title}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="footer-h">{t.footer.contact}</h2>
          <ul className="footer-list">
            {site.phone && <li><a href={telHref(site.phone)}>{site.phone}</a></li>}
            <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
            {site.telegram && <li><a href={site.telegram} target="_blank" rel="noopener">Telegram</a></li>}
            {site.whatsapp && <li><a href={site.whatsapp} target="_blank" rel="noopener">WhatsApp</a></li>}
            <li className="muted">{site.office}</li>
          </ul>
        </div>
      </div>
      <div className="wrap footer-bottom muted">
        © {year} UPNEST PARTNER. {t.footer.rights}
      </div>
    </footer>
  );
}
