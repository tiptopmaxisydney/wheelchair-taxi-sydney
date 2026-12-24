"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// Issue #26 + TipTop AI Booking Agent: AI website chat (same file on all 4 brand sites — only SITE
// differs in the layout). Talks to the backend's public web-chat endpoints. The assistant answers
// from approved knowledge and collects the trip details; as soon as they are complete the live fare from
// the Nexus fare system shows on a card, before any contact details. "Book Now" takes the contact details
// (then a secure Stripe link when online payment is on), "Email My Quote" sends the fare. With the fare
// after contact details (Nexus › AI Training & Settings), the customer confirms a summary first.
// "Talk to a person" brings in staff (Nexus › Website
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
  contact?: Partial<Contact>;
  needs_flight?: boolean;
  config: Config;
  server_time: number;
  notice?: string;
};
type QuoteOption = { vehicle_id: string; name: string; total: number; one_way: number | null; return_trip: number | null; fits: boolean; problems: string[]; passengers: number | null; suitcases: number | null };
type Trip = { from: string; to: string; when: string; return_when: string; people: string };
type Quote = { options: QuoteOption[]; selected_vehicle_id: string | null; computed_at: string; fresh: boolean; distance_estimated: boolean; approximate?: string[]; trip?: Trip };
type Contact = { passenger_name: string; phone: string; email: string; flight_number: string; flight_arrival_date: string; flight_arrival_time: string };
type Payment = { stage: string; label: string; pay_url: string | null; vehicle_name: string | null; total: number | null; delivery: string | null };
type Config = { enabled: boolean; position: "left" | "right"; quick_actions: Array<{ key: string; label: string }>; live_quotes: boolean; instant_quotes?: boolean; email_quote?: boolean; online_payment: boolean; delivery_options: string[] };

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
const NO_CONTACT: Contact = { passenger_name: "", phone: "", email: "", flight_number: "", flight_arrival_date: "", flight_arrival_time: "" };
const PENDING = ["quote_created", "payment_pending", "payment_failed", "paid_processing"];

export default function WebChat({ site, brand, side = "right", offset }: { site: string; brand: string; side?: "left" | "right"; offset?: number }) {
  const storeKey = `tt_chat_${site}`;
  const [config, setConfig] = useState<Config | null>(null);
  const [vehicle, setVehicle] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<string>("");
  const [terms, setTerms] = useState(false);
  const [cancelPolicy, setCancelPolicy] = useState(false);
  const [panel, setPanel] = useState<null | "book" | "email">(null);
  const [contact, setContact] = useState<Contact>(NO_CONTACT);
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
    call("start", { method: "POST", body: JSON.stringify({ site, token, page_url: window.location.href, instant_ui: true }) })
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
  }, [messages.length, open, busy, chat?.ready_for_review, chat?.quote?.computed_at, chat?.payment?.stage, panel]);

  const ensureChat = async (): Promise<ChatState | null> => {
    if (chat) return chat;
    const s: ChatState = await call("start", { method: "POST", body: JSON.stringify({ site, page_url: window.location.href, instant_ui: true }) });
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

  const openPanel = (p: "book" | "email") => {
    setError(null);
    // What they already told us is filled in; anything typed here stays.
    setContact((c) => {
      const next = { ...c };
      for (const k of Object.keys(next) as Array<keyof Contact>) if (!next[k]) next[k] = chat?.contact?.[k] || "";
      return next;
    });
    setPanel(p);
  };

  const emailQuote = () => run(async (token) => {
    const s = await call(`${token}/email-quote`, { method: "POST", body: JSON.stringify({ email: contact.email.trim() }) });
    if (s.notice) setError(s.notice); else setPanel(null);
    return s;
  });

  const accept = () => {
    const q = chat?.quote;
    const chosen = instant ? chosenOption?.vehicle_id : vehicle || q?.selected_vehicle_id;
    if (!chosen) return setError("Please choose a vehicle.");
    if (!terms || !cancelPolicy) return setError("Please accept the terms and the cancellation policy.");
    return run(async (token) => {
      const s = await call(`${token}/accept`, { method: "POST", body: JSON.stringify({ vehicle_id: chosen, delivery: delivery || config?.delivery_options?.[0] || "chat", accept_terms: terms, accept_cancellation: cancelPolicy, ...(instant ? { contact } : {}) }) });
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
  // Instant: the fare shows before any contact details. Otherwise the customer confirms a summary first.
  const instant = !!config?.instant_quotes;
  const showInstant = instant && !!chat && !!quote?.trip && !chat.converted && !payment;
  const showQuote = !instant && !!chat && !!quote && chat.confirmed && !chat.converted && !payment;
  const chosenOption = quote?.options.find((o) => o.vehicle_id === chosenId && o.fits) || quote?.options.find((o) => o.vehicle_id === quote.selected_vehicle_id) || null;
  const field = (k: keyof Contact) => ({ value: contact[k], onChange: (e: { target: { value: string } }) => setContact((c) => ({ ...c, [k]: e.target.value })) });
  const showQuick = !!config?.quick_actions?.length && !busy && !messages.some((m) => m.from === "customer") && status !== "waiting" && status !== "agent";
  const deliveryOptions = config?.delivery_options?.length ? config.delivery_options : ["chat"];
  // The card shows once the details are complete, or as soon as the assistant asks the customer to
  // confirm — with anything still needed listed and Confirm disabled until it is complete.
  const lastAi = [...messages].reverse().find((m) => m.from === "ai" || m.from === "agent");
  const askedToConfirm = !!lastAi && /confirm details|summary (shown )?below/i.test(lastAi.text);
  const showReview = !instant && !!chat && !chat.confirmed && !chat.converted && chat.summary.length > 0 && (chat.ready_for_review || askedToConfirm);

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

            {chat && !instant && !showReview && chat.problems.length > 0 && chat.missing.length === 0 && (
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

            {!instant && chat?.confirmed && !chat.converted && !quote && !payment && <div className="ttc-chip">✓ Details confirmed — {config?.live_quotes ? "getting your live fares…" : "our team is preparing your quote"}</div>}

            {showInstant && chosenOption && (
              <div className="ttc-card ttc-instant">
                <strong className="ttc-instant-title">Instant Quote</strong>
                <div className="ttc-instant-fare"><span>{chosenOption.name}</span><b>{money(chosenOption.total)} AUD</b></div>
                <small>Live fare calculated by Nexus. Includes GST, tolls and levies.{quote!.approximate?.length ? " This is an estimate: we’ll confirm it with the exact address." : ""}</small>
                <div className="ttc-instant-trip">
                  <p><b>{quote!.trip!.from} → {quote!.trip!.to}</b></p>
                  <p>{quote!.trip!.when}</p>
                  {quote!.trip!.return_when && <p>Return: {quote!.trip!.return_when}{chosenOption.return_trip ? ` (${money(chosenOption.one_way)} + ${money(chosenOption.return_trip)})` : ""}</p>}
                  <p>{quote!.trip!.people}</p>
                </div>
                {!quote!.fresh ? (
                  <div className="ttc-warn ttc-need">
                    <p>This fare is out of date.</p>
                    <button type="button" className="ttc-link" disabled={busy} onClick={() => run((token) => call(`${token}/quote`, { method: "POST" }))}>Refresh fare</button>
                  </div>
                ) : (
                  <>
                    {quote!.options.some((o) => o.fits && o.vehicle_id !== chosenOption.vehicle_id) && (
                      <details className="ttc-others">
                        <summary>Other vehicles</summary>
                        <div className="ttc-options" role="radiogroup" aria-label="Choose a vehicle">
                          {quote!.options.filter((o) => o.fits).map((o) => (
                            <label key={o.vehicle_id} className={`ttc-option${chosenOption.vehicle_id === o.vehicle_id ? " is-on" : ""}`}>
                              <input type="radio" name="ttc-vehicle" checked={chosenOption.vehicle_id === o.vehicle_id} onChange={() => setVehicle(o.vehicle_id)} />
                              <span className="ttc-option-name">{o.name}{o.passengers ? <small>Up to {o.passengers} passengers{o.suitcases != null ? `, ${o.suitcases} suitcases` : ""}</small> : null}</span>
                              <span className="ttc-price">{money(o.total)}</span>
                            </label>
                          ))}
                        </div>
                      </details>
                    )}
                    {panel === null && (
                      <div className="ttc-instant-actions">
                        <button type="button" className="ttc-primary" disabled={busy} onClick={() => openPanel("book")}>Book Now</button>
                        {config?.email_quote && <button type="button" className="ttc-secondary" disabled={busy} onClick={() => openPanel("email")}>Email My Quote</button>}
                      </div>
                    )}
                    {panel === "email" && (
                      <form className="ttc-form" onSubmit={(e) => { e.preventDefault(); emailQuote(); }}>
                        <label className="ttc-field">Email address<input type="email" required autoComplete="email" maxLength={200} {...field("email")} /></label>
                        <div className="ttc-card-actions"><button type="submit" className="ttc-primary" disabled={busy}>Send my quote</button><button type="button" className="ttc-link" onClick={() => setPanel(null)}>Back</button></div>
                      </form>
                    )}
                    {panel === "book" && (
                      <form className="ttc-form" onSubmit={(e) => { e.preventDefault(); accept(); }}>
                        <label className="ttc-field">Passenger name<input type="text" required autoComplete="name" maxLength={120} {...field("passenger_name")} /></label>
                        <label className="ttc-field">Mobile<input type="tel" required autoComplete="tel" maxLength={30} placeholder="0412 345 678 or +44…" {...field("phone")} /></label>
                        <label className="ttc-field">Email<input type="email" required autoComplete="email" maxLength={200} {...field("email")} /></label>
                        {chat!.needs_flight && (
                          <>
                            <label className="ttc-field">Flight number<input type="text" required maxLength={12} placeholder="QF12" {...field("flight_number")} /></label>
                            <div className="ttc-two">
                              <label className="ttc-field">Landing date<input type="date" required {...field("flight_arrival_date")} /></label>
                              <label className="ttc-field">Landing time<input type="time" required {...field("flight_arrival_time")} /></label>
                            </div>
                          </>
                        )}
                        {config?.online_payment && (
                          <label className="ttc-field">Send my payment link by
                            <select value={delivery || deliveryOptions[0]} onChange={(e) => setDelivery(e.target.value)}>
                              {deliveryOptions.map((d) => <option key={d} value={d}>{DELIVERY_LABEL[d] || d}</option>)}
                            </select>
                          </label>
                        )}
                        <label className="ttc-check"><input type="checkbox" required checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>I accept the <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">terms and conditions</a></span></label>
                        <label className="ttc-check"><input type="checkbox" required checked={cancelPolicy} onChange={(e) => setCancelPolicy(e.target.checked)} /><span>I accept the <a href={CANCEL_URL} target="_blank" rel="noopener noreferrer">cancellation policy</a></span></label>
                        <div className="ttc-card-actions"><button type="submit" className="ttc-primary" disabled={busy}>{config?.online_payment && !quote!.approximate?.length ? "Continue to payment" : "Send booking request"}</button><button type="button" className="ttc-link" onClick={() => setPanel(null)}>Back</button></div>
                        <small>{config?.online_payment ? "We never ask for card details in this chat. Payment is only through Stripe’s secure page." : "Our team confirms your booking and sends a secure payment link."}</small>
                      </form>
                    )}
                  </>
                )}
              </div>
            )}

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
