"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// Issue #26 + TipTop AI Booking Agent: AI website chat (same file on all 4 brand sites — only SITE
// differs in the layout). Talks to the backend's public web-chat endpoints. The assistant answers
// from approved knowledge and collects the trip details; the customer confirms the summary, sees live
// fares from the Nexus fare system, accepts one and pays through a secure Stripe link — the booking is
// confirmed only once the payment goes through. "Talk to a person" brings in staff (Nexus › Website
// Live Chat). A staff chat link opens with ?tt_chat=<token>. Position, quick actions and what the chat
// may do come from Nexus › AI Booking Agent › Configuration.

type Msg = { id: string; from: "customer" | "ai" | "agent" | "system"; text: string; name: string | null; at: number };
type ChatState = {
  token: string;
  status: "ai" | "waiting" | "agent" | "closed";
  agent_name: string | null;
  messages: Msg[];
  summary: Array<{ label: string; value: string }>;
  missing: string[];
  problems: string[];
  ready_for_review: boolean;
  confirmed: boolean;
  converted: boolean;
  quote: Quote | null;
  payment: Payment | null;
  config: Config;
  server_time: number;
  notice?: string;
};
type QuoteOption = { vehicle_id: string; name: string; total: number; one_way: number | null; return_trip: number | null; fits: boolean; problems: string[]; passengers: number | null; suitcases: number | null };
type Quote = { options: QuoteOption[]; selected_vehicle_id: string | null; computed_at: string; fresh: boolean; distance_estimated: boolean };
type Payment = { stage: string; label: string; pay_url: string | null; vehicle_name: string | null; total: number | null; delivery: string | null };
type Config = { enabled: boolean; position: "left" | "right"; quick_actions: Array<{ key: string; label: string }>; live_quotes: boolean; online_payment: boolean; delivery_options: string[] };

const API = process.env.NEXT_PUBLIC_API_ROOT || "";
const OPEN_POLL_MS = 4000;
const CLOSED_POLL_MS = 30000;

async function call<T = ChatState>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}web-chat/public/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data?.error_description || data?.message || "Something went wrong"), { status: res.status, data });
  return (data?.data ?? data) as T;
}

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const money = (n: number | null | undefined) => (n == null ? "" : `$${Number(n).toFixed(2)}`);
const TERMS_URL = "https://bookings.tiptopride.com.au/terms";
const CANCEL_URL = "https://bookings.tiptopride.com.au/cancel_policy";
const DELIVERY_LABEL: Record<string, string> = { email: "Email", sms: "Text message", chat: "Here in the chat" };
// Shown at once while the server answers.
const tempMessage = (text: string): Msg => { const at = Date.now(); return { id: `tmp-${at}`, from: "customer", text, name: null, at }; };
const PENDING = ["quote_created", "payment_pending", "payment_failed", "paid_processing"];

export default function WebChat({ site, brand, side = "right", offset }: { site: string; brand: string; side?: "left" | "right"; offset?: number }) {
  const storeKey = `tt_chat_${site}`;
  const [config, setConfig] = useState<Config | null>(null);
  const [vehicle, setVehicle] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<string>("");
  const [terms, setTerms] = useState(false);
  const [cancelPolicy, setCancelPolicy] = useState(false);
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<ChatState | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const lastAt = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const apply = useCallback((s: ChatState, replace = false) => {
    if (s.config) setConfig(s.config);
    if (!s.token) return; // chat switched off for this website (Nexus › AI Configuration)
    setChat(s);
    try { localStorage.setItem(storeKey, s.token); } catch { /* private mode */ }
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = (s.messages || []).filter((m) => !seen.has(m.id));
      if (!openRef.current) setUnread((u) => u + fresh.filter((m) => m.from === "agent").length);
      const next = replace ? s.messages || [] : [...prev, ...fresh];
      if (next.length) lastAt.current = Math.max(lastAt.current, ...next.map((m) => m.at));
      return next;
    });
  }, [storeKey]);

  // Widget settings from Nexus (on/off, side, quick actions, live fares, online payment).
  useEffect(() => {
    if (!API) return;
    call<Config>(`config/${site}`).then(setConfig).catch(() => undefined);
  }, [site]);

  // Resume an earlier chat, or open a staff chat link (?tt_chat=…).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkToken = params.get("tt_chat");
    let saved: string | null = null;
    try { saved = localStorage.getItem(storeKey); } catch { /* ignore */ }
    const token = linkToken || saved;
    if (!token || !API) return;
    call("start", { method: "POST", body: JSON.stringify({ site, token, page_url: window.location.href }) })
      .then((s: ChatState) => {
        if (s.token !== token && !linkToken) return; // expired: start fresh when they open it
        apply(s, true);
        if (linkToken) {
          setOpen(true);
          params.delete("tt_chat");
          const q = params.toString();
          window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
        }
      })
      .catch(() => { try { localStorage.removeItem(storeKey); } catch { /* ignore */ } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll for staff replies (fast while open; slowly while a person is handling it and it's closed).
  useEffect(() => {
    if (!chat?.token) return;
    const live = open || chat.status === "agent" || chat.status === "waiting" || PENDING.includes(chat.payment?.stage || "");
    if (!live) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      call(`${chat.token}?after=${lastAt.current}`).then((s: ChatState) => apply(s)).catch(() => undefined);
    }, open ? OPEN_POLL_MS : CLOSED_POLL_MS);
    return () => window.clearInterval(id);
  }, [chat?.token, chat?.status, chat?.payment?.stage, open, apply]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, open, busy, chat?.ready_for_review, chat?.quote?.computed_at, chat?.payment?.stage]);

  const ensureChat = async (): Promise<ChatState | null> => {
    if (chat) return chat;
    const s: ChatState = await call("start", { method: "POST", body: JSON.stringify({ site, page_url: window.location.href }) });
    apply(s, true);
    return s;
  };

  const onOpen = async () => {
    setOpen(true);
    setUnread(0);
    setError(null);
    if (!chat && API) {
      try { await ensureChat(); } catch (e) { setError(messageOf(e, "Chat is unavailable right now. Please call us.")); }
    }
    window.setTimeout(() => inputRef.current?.focus(), 150);
  };

  const run = async (fn: (token: string) => Promise<ChatState>) => {
    setBusy(true);
    setError(null);
    try {
      const c = await ensureChat();
      if (c) apply(await fn(c.token));
    } catch (e) {
      setError(messageOf(e, "Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const quick = async (key: string, label: string) => {
    if (busy) return;
    if (key === "agent") return run((token) => call(`${token}/agent`, { method: "POST" }));
    const temp = tempMessage(label);
    setMessages((m) => [...m, temp]);
    // The server stores the quick action as the customer's message, so the placeholder goes once it answers.
    await run((token) => call(`${token}/message`, { method: "POST", body: JSON.stringify({ quick_action: key }) }));
    setMessages((m) => m.filter((x) => x.id !== temp.id));
  };

  const accept = () => {
    const q = chat?.quote;
    const chosen = vehicle || q?.selected_vehicle_id;
    if (!chosen) return setError("Please choose a vehicle.");
    if (!terms || !cancelPolicy) return setError("Please accept the terms and the cancellation policy.");
    return run(async (token) => {
      const s = await call(`${token}/accept`, { method: "POST", body: JSON.stringify({ vehicle_id: chosen, delivery: delivery || config?.delivery_options?.[0] || "chat", accept_terms: terms, accept_cancellation: cancelPolicy }) });
      if (s.notice) setError(s.notice);
      return s;
    });
  };

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setText("");
    // Shown at once; the server copy (same text) replaces it when the reply arrives.
    const temp: Msg = { id: `tmp-${Date.now()}`, from: "customer", text: t, name: null, at: Date.now() };
    setMessages((m) => [...m, temp]);
    await run((token) => call(`${token}/message`, { method: "POST", body: JSON.stringify({ text: t }) }));
    setMessages((m) => {
      const others = m.filter((x) => x.id !== temp.id);
      return others.some((x) => x.from === "customer" && x.text === t) ? others : [...others, temp];
    });
  };

  const status = chat?.status;
  const payment = chat?.payment || null;
  const subtitle = payment?.stage === "booking_confirmed" || payment?.stage === "booked" ? `${payment.label}`
    : payment && PENDING.includes(payment.stage) ? payment.label
    : status === "agent" && chat?.agent_name ? `Chatting with ${chat.agent_name}` : status === "waiting" ? "A team member will join shortly" : "Booking assistant · replies instantly";
  const position = config?.position || side;
  const quote = chat?.quote || null;
  const chosenId = vehicle || quote?.selected_vehicle_id || null;
  const showQuote = !!chat && !!quote && chat.confirmed && !chat.converted && !payment;
  const showQuick = !!config?.quick_actions?.length && !busy && !messages.some((m) => m.from === "customer") && status !== "waiting" && status !== "agent";
  const deliveryOptions = config?.delivery_options?.length ? config.delivery_options : ["chat"];
  // The card shows once the details are complete, or as soon as the assistant asks the customer to
  // confirm — with anything still needed listed and Confirm disabled until it is complete.
  const lastAi = [...messages].reverse().find((m) => m.from === "ai" || m.from === "agent");
  const askedToConfirm = !!lastAi && /confirm details|summary (shown )?below/i.test(lastAi.text);
  const showReview = !!chat && !chat.confirmed && !chat.converted && chat.summary.length > 0 && (chat.ready_for_review || askedToConfirm);

  return (
    config && !config.enabled && !chat ? null :
    <div className={`ttc-root ttc-${position}`} style={offset ? ({ "--ttc-gap": `${offset}px` } as CSSProperties) : undefined}>
      {open && (
        <section className="ttc-panel" role="dialog" aria-label={`${brand} chat`}>
          <header className="ttc-head">
            <div className="ttc-head-text">
              <strong>{brand}</strong>
              <span>{subtitle}</span>
            </div>
            {status !== "agent" && status !== "waiting" && (
              <button type="button" className="ttc-agent-btn" disabled={busy} onClick={() => run((token) => call(`${token}/agent`, { method: "POST" }))}>
                Talk to a person
              </button>
            )}
            <button type="button" className="ttc-close" aria-label="Close chat" onClick={() => setOpen(false)}>×</button>
          </header>

          <div className="ttc-list" ref={listRef} aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`ttc-msg ttc-${m.from}`}>
                {m.from === "agent" && m.name && <span className="ttc-name">{m.name}</span>}
                <p>{m.text}</p>
              </div>
            ))}
            {busy && <div className="ttc-msg ttc-ai ttc-typing" aria-label="Typing"><span /><span /><span /></div>}

            {chat && !showReview && chat.problems.length > 0 && chat.missing.length === 0 && (
              <div className="ttc-card ttc-warn">{chat.problems.map((p) => <p key={p}>{p}</p>)}</div>
            )}

            {showReview && (
              <div className="ttc-card">
                <strong>Please check your details</strong>
                <dl>
                  {chat!.summary.map((r) => (
                    <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>
                  ))}
                </dl>
                {(chat!.missing.length > 0 || chat!.problems.length > 0) && (
                  <div className="ttc-warn ttc-need">
                    {chat!.missing.length > 0 && <p>Still needed: {chat!.missing.join(", ")}. Just type it in the chat.</p>}
                    {chat!.problems.map((p) => <p key={p}>{p}</p>)}
                  </div>
                )}
                <div className="ttc-card-actions">
                  <button type="button" className="ttc-primary" disabled={busy || !chat!.ready_for_review} onClick={() => run((token) => call(`${token}/confirm`, { method: "POST" }))}>Confirm details</button>
                  <button type="button" className="ttc-link" onClick={() => { setText("I need to change "); inputRef.current?.focus(); }}>Something’s wrong</button>
                </div>
                <small>Prices, availability and payment are confirmed by our team — nothing is booked until they confirm it with you.</small>
              </div>
            )}
            {showQuick && (
              <div className="ttc-quick">
                {config!.quick_actions.map((q) => <button key={q.key} type="button" onClick={() => quick(q.key, q.label)}>{q.label}</button>)}
              </div>
            )}

            {chat?.confirmed && !chat.converted && !quote && !payment && <div className="ttc-chip">✓ Details confirmed — {config?.live_quotes ? "getting your live fares…" : "our team is preparing your quote"}</div>}

            {/* Phase 2: live fares from the Nexus fare system (never from the AI) */}
            {showQuote && (
              <div className="ttc-card">
                <strong>Your live quote</strong>
                {!quote!.fresh ? (
                  <div className="ttc-warn ttc-need">
                    <p>These fares are out of date.</p>
                    <button type="button" className="ttc-link" disabled={busy} onClick={() => run((token) => call(`${token}/quote`, { method: "POST" }))}>Refresh fares</button>
                  </div>
                ) : null}
                <div className="ttc-options" role="radiogroup" aria-label="Choose a vehicle">
                  {quote!.options.map((o) => (
                    <label key={o.vehicle_id} className={`ttc-option${chosenId === o.vehicle_id ? " is-on" : ""}${o.fits ? "" : " is-off"}`}>
                      <input type="radio" name="ttc-vehicle" disabled={!o.fits} checked={chosenId === o.vehicle_id} onChange={() => setVehicle(o.vehicle_id)} />
                      <span className="ttc-option-name">{o.name}{o.passengers ? <small> · up to {o.passengers} passengers{o.suitcases != null ? `, ${o.suitcases} suitcases` : ""}</small> : null}{!o.fits && o.problems[0] ? <small className="ttc-bad">{o.problems[0]}</small> : null}{o.return_trip ? <small>One way {money(o.one_way)} + return {money(o.return_trip)}</small> : null}</span>
                      <span className="ttc-price">{money(o.total)}</span>
                    </label>
                  ))}
                </div>
                <small>Total in AUD incl. GST, tolls and fees, from our fare system{quote!.distance_estimated ? " (distance estimated — our team will check it)" : ""}.</small>
                <div className="ttc-accept">
                  <label className="ttc-field">Send my {config?.online_payment ? "payment link" : "quote"} by
                    <select value={delivery || deliveryOptions[0]} onChange={(e) => setDelivery(e.target.value)}>
                      {deliveryOptions.map((d) => <option key={d} value={d}>{DELIVERY_LABEL[d] || d}</option>)}
                    </select>
                  </label>
                  <label className="ttc-check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /> I accept the <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">terms and conditions</a></label>
                  <label className="ttc-check"><input type="checkbox" checked={cancelPolicy} onChange={(e) => setCancelPolicy(e.target.checked)} /> I accept the <a href={CANCEL_URL} target="_blank" rel="noopener noreferrer">cancellation policy</a></label>
                </div>
                <div className="ttc-card-actions">
                  <button type="button" className="ttc-primary" disabled={busy || !quote!.fresh || !chosenId || !terms || !cancelPolicy} onClick={accept}>{config?.online_payment ? "Accept quote & continue to payment" : "Accept quote"}</button>
                  <button type="button" className="ttc-link" onClick={() => { setText("I need to change "); inputRef.current?.focus(); }}>Modify booking</button>
                </div>
                <small>We never ask for card details in this chat. Payment is only through Stripe’s secure page.</small>
              </div>
            )}

            {/* Phase 3: quote / payment / booking status, straight from Nexus */}
            {payment && (
              <div className={`ttc-card ttc-pay ttc-pay-${payment.stage}`}>
                <strong>{payment.label || "Quote accepted"}</strong>
                {(payment.vehicle_name || payment.total != null) && <p>{payment.vehicle_name}{payment.total != null ? ` · ${money(payment.total)} AUD` : ""}</p>}
                {payment.pay_url && <a className="ttc-primary ttc-pay-btn" href={payment.pay_url} target="_blank" rel="noopener noreferrer">{payment.stage === "payment_failed" ? "Try paying again" : "Pay securely"}</a>}
                {payment.pay_url && <small>Opens Stripe’s secure payment page. Your booking is confirmed once the payment goes through.</small>}
              </div>
            )}
          </div>

          {error && <div className="ttc-error" role="alert">{error}</div>}

          <form className="ttc-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={1000}
              placeholder="Type your message…"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            />
            <button type="submit" disabled={busy || !text.trim()} aria-label="Send">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z" /></svg>
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button type="button" className="ttc-launcher" onClick={onOpen} aria-label={`Chat with ${brand}`}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2zm3 6v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2z" /></svg>
          <span className="ttc-launcher-label">Chat with us</span>
          {unread > 0 && <span className="ttc-badge">{unread}</span>}
        </button>
      )}
    </div>
  );
}
