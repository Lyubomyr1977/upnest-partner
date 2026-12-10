import { LeadForm } from "@/components/LeadForm";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/ui";
import { getDict, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { site, telHref } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/kontakt">) {
  const { locale } = await params;
  const t = getDict(locale);
  return pageMeta(locale as Locale, "contact", t.contact.metaTitle, t.contact.metaDesc);
}

export default async function ContactPage({ params }: PageProps<"/[locale]/kontakt">) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const c = t.contact;
  const map = `https://www.google.com/maps?q=${encodeURIComponent(site.office)}&output=embed`;
  return (
    <>
      <PageHero kicker={c.kicker} title={c.title} lead={c.lead} />
      <section className="section section-tight">
        <div className="wrap split">
          <div>
            <h2>{c.formTitle}</h2>
            <dl className="contact-list">
              {site.phone && <div><dt><Icon name="phone" /> {c.phone}</dt><dd><a href={telHref(site.phone)}>{site.phone}</a></dd></div>}
              <div><dt><Icon name="mail" /> {c.email}</dt><dd><a href={`mailto:${site.email}`}>{site.email}</a></dd></div>
              {(site.telegram || site.whatsapp) && (
                <div><dt><Icon name="telegram" /> {c.messengers}</dt><dd className="inline-links">
                  {site.telegram && <a href={site.telegram} target="_blank" rel="noopener">Telegram</a>}
                  {site.whatsapp && <a href={site.whatsapp} target="_blank" rel="noopener">WhatsApp</a>}
                </dd></div>
              )}
              <div><dt><Icon name="pin" /> {c.office}</dt><dd>{site.office}</dd></div>
              {site.hours && <div><dt><Icon name="clock" /> {c.hours}</dt><dd>{site.hours}</dd></div>}
            </dl>
          </div>
          <div className="form-card">
            <LeadForm locale={locale} t={t} kind="recruit" cities={site.cities} />
          </div>
        </div>
      </section>
      <section className="section section-tight" aria-labelledby="map-h">
        <div className="wrap">
          <h2 id="map-h">{c.mapTitle}</h2>
          <div className="map">
            <iframe title={c.mapTitle} src={map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>
    </>
  );
}
