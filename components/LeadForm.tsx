"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { href, type Dict, type Locale } from "@/lib/i18n";
import { COOPERATIONS, LANGS, PERIODS, PLATFORMS, VEHICLE_STATUSES } from "@/lib/validation/lead";
import { readAttribution } from "./Tracking";

export type LeadKind = "recruit" | "rental" | "partner";
const langLabel = { pl: "Polski", uk: "Українська", ru: "Русский", en: "English" } as const;

export function LeadForm({
  locale, t, kind = "recruit", cities, models = [], model, vehicleStatus, id, chatSession,
}: {
  locale: Locale; t: Dict; kind?: LeadKind; cities: string[];
  models?: string[]; model?: string; vehicleStatus?: (typeof VEHICLE_STATUSES)[number]; id?: string; chatSession?: string;
}) {
  const f = t.form;
  const uid = useId();
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fid = (n: string) => `${uid}-${n}`;

  function validate(d: Record<string, string>) {
    const e: Record<string, string> = {};
    if ((d.name || "").trim().length < 2) e.name = f.errors.name;
    if (!/^[+\d][\d\s()-]{7,}$/.test((d.phone || "").trim()) || (d.phone || "").replace(/\D/g, "").length < 9) e.phone = f.errors.phone;
    if (kind === "partner" && (d.company || "").trim().length < 2) e.company = f.errors.company;
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = f.errors.email;
    if (!d.consent) e.consent = f.errors.consent;
    return e;
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const e = validate(data);
    setErrors(e);
    if (Object.keys(e).length) {
      form.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus();
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, type: kind, locale, pagePath: location.pathname, ...readAttribution(), ...(chatSession ? { chatSession } : {}) }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 422 && json.errors) {
        const mapped: Record<string, string> = {};
        for (const k of Object.keys(json.errors)) mapped[k] = (f.errors as Record<string, string>)[k] ?? f.errors.server;
        setErrors(mapped);
        setSending(false);
        return;
      }
      if (res.status === 429) throw new Error("rate");
      if (!res.ok || !json.leadNumber) throw new Error("server");
      router.push(`${href(locale, "thanks")}?n=${encodeURIComponent(json.leadNumber)}`);
    } catch (err) {
      setErrors({ server: (err as Error).message === "rate" ? f.errors.rate : f.errors.server });
      setSending(false);
    }
  }

  const field = (name: string, label: string, control: ReactNode, opts: { optional?: boolean; wide?: boolean } = {}) => (
    <div className={`field${opts.wide ? " field-wide" : ""}`}>
      <label htmlFor={fid(name)}>
        {label}{opts.optional && <span className="muted"> ({f.optional})</span>}
      </label>
      {control}
      {errors[name] && <p className="field-error" id={fid(`${name}-err`)}>{errors[name]}</p>}
    </div>
  );
  const aria = (name: string) => ({
    id: fid(name),
    name,
    "aria-invalid": !!errors[name] || undefined,
    "aria-describedby": errors[name] ? fid(`${name}-err`) : undefined,
  });
  const select = (name: string, opts: [string, string][], def?: string) => (
    <select {...aria(name)} defaultValue={def ?? opts[0]?.[0]}>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const cityOpts: [string, string][] = [...cities.map((c): [string, string] => [c, c]), ["other", f.otherCity]];

  return (
    <form className="lead-form" onSubmit={onSubmit} noValidate id={id} data-kind={kind}>
      {kind === "partner" && field("company", f.company, <input {...aria("company")} autoComplete="organization" required />)}
      {field("name", kind === "partner" ? f.contactName : f.name, <input {...aria("name")} autoComplete="name" required />)}
      {field("phone", f.phone, <input {...aria("phone")} type="tel" inputMode="tel" autoComplete="tel" required placeholder="+48" />)}
      {kind === "partner" && field("email", f.email, <input {...aria("email")} type="email" autoComplete="email" />, { optional: true })}

      {kind === "recruit" && (
        <>
          {field("vehicleStatus", f.vehicleStatus, select("vehicleStatus", VEHICLE_STATUSES.map((v) => [v, f.vehicleStatuses[v]]), vehicleStatus))}
          {field("platform", f.platform, select("platform", PLATFORMS.map((p) => [p, p === "any" ? f.anyPlatform : p]), "any"))}
          {field("language", f.language, select("language", LANGS.map((l) => [l, langLabel[l]]), locale))}
        </>
      )}

      {kind === "rental" && (
        <>
          {field("model", f.model, select("model", [["", f.anyModel], ...models.map((m): [string, string] => [m, m])], model ?? ""))}
          {field("startDate", f.startDate, <input {...aria("startDate")} type="date" min={new Date().toISOString().slice(0, 10)} />, { optional: true })}
          {field("period", f.period, select("period", PERIODS.map((p) => [p, f.periods[p]])))}
        </>
      )}

      {kind === "partner" && (
        <>
          {field("cooperation", f.cooperation, select("cooperation", COOPERATIONS.map((c) => [c, f.cooperations[c]])))}
          {field("fleetSize", f.fleetSize, <input {...aria("fleetSize")} inputMode="numeric" />, { optional: true })}
        </>
      )}

      {field("city", f.city, select("city", cityOpts))}
      {field("comment", f.comment, <textarea {...aria("comment")} rows={3} />, { optional: true, wide: true })}

      <div className="hp" aria-hidden="true">
        <label htmlFor={fid("website")}>Website</label>
        <input id={fid("website")} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="field field-wide">
        <label className="check">
          <input type="checkbox" name="consent" value="yes"
            aria-invalid={!!errors.consent || undefined} aria-describedby={errors.consent ? fid("consent-err") : undefined} />
          <span>{f.consent} <Link href={href(locale, "privacy")}>{f.consentLink}</Link>.</span>
        </label>
        {errors.consent && <p className="field-error" id={fid("consent-err")}>{errors.consent}</p>}
      </div>

      <div className="field-wide">
        <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
          {sending ? f.sending : f.submit}
        </button>
        {errors.server && <p className="field-error" role="alert">{errors.server}</p>}
      </div>
    </form>
  );
}
