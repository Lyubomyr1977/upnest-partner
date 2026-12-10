"use client";

import { useEffect, useRef, useState } from "react";
import type { Dict, Locale } from "@/lib/i18n";
import type { ChatAction } from "@/lib/ai/assistant";
import { LeadForm } from "./LeadForm";

type Turn = { role: "user" | "assistant"; text: string; actions?: ChatAction[] };
const SESSION_KEY = "upnest_chat_session";

function sessionId() {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID().replace(/-/g, "");
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function AssistantWidget({ locale, t, cities }: { locale: Locale; t: Dict; cities: string[] }) {
  const a = t.assistant;
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sid, setSid] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setSid(sessionId()), []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy]);
  useEffect(() => {
    if (open) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function send(message: string) {
    const msg = message.trim();
    if (!msg || busy) return;
    setError("");
    setText("");
    const history = turns.map(({ role, text }) => ({ role, text }));
    setTurns((x) => [...x, { role: "user", text: msg }]);
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId: sid || sessionId(), lang: locale, text: msg, history }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.reply) throw new Error();
      setTurns((x) => [...x, { role: "assistant", text: json.reply, actions: json.actions }]);
    } catch {
      setError(a.error);
      setTurns((x) => x.slice(0, -1));
      setText(msg);
    } finally {
      setBusy(false);
    }
  }

  const lastActions = [...turns].reverse().find((x) => x.role === "assistant")?.actions ?? [];
  const apply = lastActions.find((x): x is Extract<ChatAction, { kind: "apply" }> => x.kind === "apply");
  const manager = lastActions.some((x) => x.kind === "manager");

  return (
    <>
      <button type="button" className="ai-fab" aria-expanded={open} aria-controls="ai-panel" onClick={() => setOpen((o) => !o)}>
        <span className="ai-fab-dot" aria-hidden="true" />
        {a.open}
      </button>
      {open && (
        <section id="ai-panel" className="ai-panel" role="dialog" aria-label={a.title}>
          <header className="ai-head">
            <strong>{a.title}</strong>
            <button type="button" className="ai-close" onClick={() => setOpen(false)} aria-label={a.close}>×</button>
          </header>
          <div className="ai-list" ref={listRef} aria-live="polite">
            <p className="ai-msg ai-msg-bot">{a.greeting}</p>
            {turns.length === 0 && (
              <div className="ai-choices">
                {a.choices.map((c) => (
                  <button key={c} type="button" className="chip" onClick={() => send(c)}>{c}</button>
                ))}
              </div>
            )}
            {turns.map((m, i) => (
              <p key={i} className={`ai-msg ${m.role === "user" ? "ai-msg-user" : "ai-msg-bot"}`}>{m.text}</p>
            ))}
            {busy && <p className="ai-msg ai-msg-bot ai-typing" aria-label="…"><span /><span /><span /></p>}
            {manager && !apply && <p className="ai-note">{a.manager}</p>}
            {(apply || manager) && sid && (
              <div className="ai-form">
                <p className="ai-form-title">{a.formTitle}</p>
                <LeadForm
                  locale={locale}
                  t={t}
                  kind={apply?.leadType ?? "recruit"}
                  vehicleStatus={apply?.vehicleStatus ?? undefined}
                  cities={cities}
                  chatSession={sid}
                />
              </div>
            )}
          </div>
          {error && <p className="field-error ai-error">{error}</p>}
          <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder={a.placeholder} maxLength={1000} aria-label={a.placeholder} />
            <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()}>{a.send}</button>
          </form>
          <p className="ai-disclaimer">{a.note}</p>
        </section>
      )}
    </>
  );
}
