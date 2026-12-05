// Website booking monitoring (Nexus › Website Monitoring). Sends anonymous booking-stage events to
// the TipTop API: a random per-tab session id, the event name and short technical properties only.
// NEVER pass names, emails, phones, addresses, notes, card or payment data here — the API drops
// anything not on its allow-list (tipopride-backend/src/website-monitoring/website-monitoring.events.ts).
import * as Sentry from "@sentry/nextjs";

const API_ROOT = process.env.NEXT_PUBLIC_API_ROOT;
const SESSION_KEY = "tt_mon_sid";

export type MonitorEvent =
  | "booking_form_viewed" | "booking_started" | "journey_details_completed" | "pricing_requested" | "pricing_loaded"
  | "pricing_failed" | "vehicle_selected" | "extras_selected" | "validation_failed" | "passenger_details_completed"
  | "checkout_started" | "payment_failed" | "booking_confirmed" | "booking_submission_failed" | "booking_retry_clicked"
  | "support_clicked" | "manual_quote_clicked" | "address_lookup_failed" | "page_error"
  | "app_promo_viewed" | "app_download_click";

export type MonitorProps = {
  step?: number; vehicle_type?: string; booking_type?: string; journey_type?: string; error_category?: string;
  http_status?: number; error_code?: string; duration_ms?: number; retry_count?: number; field?: string; fields?: string[];
  vehicles_count?: number; fare?: number; ref?: string; channel?: string;
  placement?: string; store?: string; // app promotion
};

const randomId = (len = 20) => {
  const bytes = new Uint8Array(len);
  (globalThis.crypto || (window as any).msCrypto).getRandomValues(bytes);
  return Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
};

// Per browser tab (sessionStorage), so it survives the Stripe redirect to /thank-you but is not a
// long-lived identifier.
export function monitorSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = randomId();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return ((window as any).__ttMonSid ||= randomId());
  }
}

// Short, non-sensitive reference the customer can quote to the booking team ("W-7K2P9X").
export const supportReference = () => `W-${randomId(6).toUpperCase()}`;

let queue: any[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const once = new Set<string>();

function flush() {
  timer = null;
  if (!queue.length || !API_ROOT || typeof window === "undefined") return;
  const body = JSON.stringify({ session_id: monitorSessionId(), site: window.location.hostname, events: queue.splice(0, 25) });
  const url = `${API_ROOT}website-monitoring/events`;
  try {
    // sendBeacon survives page unloads (customer leaving); fetch keepalive is the fallback.
    const ok = typeof navigator !== "undefined" && navigator.sendBeacon?.(url, new Blob([body], { type: "text/plain" }));
    if (!ok) fetch(url, { method: "POST", body, headers: { "Content-Type": "text/plain" }, keepalive: true }).catch(() => {});
  } catch {
    // Monitoring must never break the booking form.
  }
  if (queue.length) timer = setTimeout(flush, 500);
}

export function track(event: MonitorEvent, props: MonitorProps = {}, opts: { onceKey?: string } = {}) {
  if (typeof window === "undefined") return;
  if (opts.onceKey) {
    if (once.has(opts.onceKey)) return;
    once.add(opts.onceKey);
  }
  queue.push({ event, props, at: Date.now(), path: window.location.pathname });
  if (!timer) timer = setTimeout(flush, 1500);
  if (/(failed|error)$/.test(event)) flush();
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
}

// Sanitised failure category for an API error (superagent / fetch).
export function errorCategory(err: any): { error_category: string; http_status?: number; error_code?: string } {
  const status = Number(err?.status || err?.response?.status) || undefined;
  if (err?.timeout || err?.code === "ECONNABORTED" || /timeout/i.test(String(err?.message))) return { error_category: "timeout", http_status: status };
  if (!status) return { error_category: typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "network", error_code: String(err?.code || "").slice(0, 40) || undefined };
  const code = err?.response?.body?.error_code || err?.response?.body?.error || undefined;
  return { error_category: status >= 500 ? "http_5xx" : "http_4xx", http_status: status, error_code: code ? String(code).slice(0, 40) : undefined };
}

// Failures also go to Sentry (technical context only; Sentry's PII scrubbing stays on).
export function reportFailure(stage: string, info: { error_category: string; http_status?: number; error_code?: string; ref?: string; duration_ms?: number }) {
  try {
    Sentry.captureMessage(`Website booking: ${stage} failed (${info.error_category}${info.http_status ? ` ${info.http_status}` : ""})`, {
      level: "error",
      tags: { booking_stage: stage, error_category: info.error_category, http_status: info.http_status ? String(info.http_status) : "none" },
      extra: { support_ref: info.ref, error_code: info.error_code, duration_ms: info.duration_ms, monitor_session: monitorSessionId().slice(0, 8) },
      fingerprint: ["website-booking", stage, info.error_category, String(info.http_status || "")],
    });
  } catch {
    // ignore
  }
}

// Pricing status shared between the booking form (which fetches prices) and the recovery panel on
// step 2, without threading props through the wizard.
export const PRICING_STATUS_EVENT = "tt:pricing-status";
export const PRICING_RETRY_EVENT = "tt:pricing-retry";
export type PricingStatus = { state: "idle" | "loading" | "ok" | "failed"; ref?: string; category?: string };
export const emitPricingStatus = (s: PricingStatus) => {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<PricingStatus>(PRICING_STATUS_EVENT, { detail: s }));
};
