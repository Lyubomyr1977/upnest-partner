import Link from "next/link";
import { href, type Dict, type Locale } from "@/lib/i18n";
import { site, telHref } from "@/lib/site";
import { Icon } from "./Icon";

/** Fixed action bar on phones: apply + call / messenger. */
export function MobileBar({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <div className="mobile-bar">
      <Link href={href(locale, "apply")} className="btn btn-primary">{t.cta.apply}</Link>
      {site.phone && (
        <a href={telHref(site.phone)} className="btn btn-icon" aria-label={t.cta.call}><Icon name="phone" /></a>
      )}
      {site.telegram && (
        <a href={site.telegram} className="btn btn-icon" aria-label={t.cta.telegram} target="_blank" rel="noopener"><Icon name="telegram" /></a>
      )}
      {site.whatsapp && (
        <a href={site.whatsapp} className="btn btn-icon" aria-label={t.cta.whatsapp} target="_blank" rel="noopener"><Icon name="whatsapp" /></a>
      )}
    </div>
  );
}
