import Link from "next/link";
import type { ReactNode } from "react";
import { href, type Dict, type Locale, type RouteKey } from "@/lib/i18n";
import { site, telHref } from "@/lib/site";
import { Icon } from "./Icon";
import { LeadForm, type LeadKind } from "./LeadForm";

export function Section({
  id, title, lead, children, tone, className = "",
}: { id?: string; title: string; lead?: string; children: ReactNode; tone?: "light" | "raised"; className?: string }) {
  return (
    <section id={id} className={`section ${tone ? `tone-${tone}` : ""} ${className}`}>
      <div className="wrap">
        <div className="section-head">
          <h2>{title}</h2>
          {lead && <p className="lead">{lead}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function PageHero({
  kicker, title, lead, children,
}: { kicker: string; title: string; lead: string; children?: ReactNode }) {
  return (
    <section className="page-hero">
      <div className="wrap">
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        {children && <div className="actions">{children}</div>}
      </div>
    </section>
  );
}

export function Steps({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={s.title} className="step">
          <span className="step-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

export function FeatureGrid({ items, cols = 3 }: { items: { title: string; text: string }[]; cols?: 2 | 3 | 4 }) {
  return (
    <ul className={`grid grid-${cols}`}>
      {items.map((b) => (
        <li key={b.title} className="card">
          <span className="card-dot" aria-hidden="true"><Icon name="check" size={18} /></span>
          <h3>{b.title}</h3>
          <p>{b.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="checklist">
      {items.map((i) => (
        <li key={i}><Icon name="check" size={18} /><span>{i}</span></li>
      ))}
    </ul>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((it) => (
        <details key={it.q}>
          <summary>{it.q}</summary>
          <p>{it.a}</p>
        </details>
      ))}
    </div>
  );
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

export function Platforms() {
  return (
    <ul className="platforms">
      {site.platforms.map((p) => <li key={p}>{p}</li>)}
    </ul>
  );
}

export function RouteCard({ locale, route, title, text, more }: { locale: Locale; route: RouteKey; title: string; text: string; more: string }) {
  return (
    <Link href={href(locale, route)} className="card card-link route-card">
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="more">{more} <Icon name="arrow" size={18} /></span>
    </Link>
  );
}

export function ContactLinks({ t }: { t: Dict }) {
  return (
    <ul className="contact-links">
      {site.phone && <li><a href={telHref(site.phone)}><Icon name="phone" /> {site.phone}</a></li>}
      <li><a href={`mailto:${site.email}`}><Icon name="mail" /> {site.email}</a></li>
      {site.telegram && <li><a href={site.telegram} target="_blank" rel="noopener"><Icon name="telegram" /> {t.cta.telegram}</a></li>}
      {site.whatsapp && <li><a href={site.whatsapp} target="_blank" rel="noopener"><Icon name="whatsapp" /> {t.cta.whatsapp}</a></li>}
      <li><span><Icon name="pin" /> {site.office}</span></li>
    </ul>
  );
}

/** Closing block with the lead form, used at the bottom of most pages. */
export function FormSection({
  locale, t, title, lead, kind = "recruit", id = "zgloszenie", models, vehicleStatus,
}: {
  locale: Locale; t: Dict; title: string; lead?: string;
  kind?: LeadKind; id?: string; models?: string[]; vehicleStatus?: "own" | "rent" | "working";
}) {
  return (
    <section id={id} className="section form-section">
      <div className="wrap split">
        <div>
          <h2>{title}</h2>
          <p className="lead">{lead ?? t.home.finalLead}</p>
          <ContactLinks t={t} />
        </div>
        <div className="form-card">
          <LeadForm locale={locale} t={t} kind={kind} models={models} vehicleStatus={vehicleStatus} cities={site.cities} />
        </div>
      </div>
    </section>
  );
}
