import type { Dict } from "@/lib/i18n";

export function LegalPage({ t, doc }: { t: Dict; doc: { title: string; sections: { h: string; p: string }[] } }) {
  return (
    <article className="section prose-page">
      <div className="wrap narrow">
        <h1>{doc.title}</h1>
        <p className="muted">{t.legal.updated}: 09.12.2026</p>
        {doc.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            <p>{s.p}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
