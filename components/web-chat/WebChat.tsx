"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// Issue #26: AI website chat (same file on all 4 brand sites — only SITE / side differ in the layout).
// Talks to the backend's public web-chat endpoints. The assistant collects the trip details, the
// customer confirms the summary, and a TipTop team member checks availability and sends the quote or
// booking. "Talk to a person" brings in staff (Nexus › Website Live Chat). A staff chat link opens
// with ?tt_chat=<token>.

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
  server_time: number;
};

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

export default function WebChat({ site, brand, side = "left", offset }: { site: string; brand: string; side?: "left" | "right"; offset?: number }) {
  const storeKey = `tt_chat_${site}`;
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
    const live = open || chat.status === "agent" || chat.status === "waiting";
    if (!live) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      call(`${chat.token}?after=${lastAt.current}`).then((s: ChatState) => apply(s)).catch(() => undefined);
    }, open ? OPEN_POLL_MS : CLOSED_POLL_MS);
    return () => window.clearInterval(id);
  }, [chat?.token, chat?.status, open, apply]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, open, busy, chat?.ready_for_review]);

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
  const subtitle = status === "agent" && chat?.agent_name ? `Chatting with ${chat.agent_name}` : status === "waiting" ? "A team member will join shortly" : "Booking assistant · replies instantly";
  // The card shows once the details are complete, or as soon as the assistant asks the customer to
  // confirm — with anything still needed listed and Confirm disabled until it is complete.
  const lastAi = [...messages].reverse().find((m) => m.from === "ai" || m.from === "agent");
  const askedToConfirm = !!lastAi && /confirm details|summary (shown )?below/i.test(lastAi.text);
  const showReview = !!chat && !chat.confirmed && !chat.converted && chat.summary.length > 0 && (chat.ready_for_review || askedToConfirm);

  return (
    <div className={`ttc-root ttc-${side}`} style={offset ? ({ "--ttc-gap": `${offset}px` } as CSSProperties) : undefined}>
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
            {chat?.confirmed && !chat.converted && <div className="ttc-chip">✓ Details confirmed — our team is preparing your quote</div>}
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
