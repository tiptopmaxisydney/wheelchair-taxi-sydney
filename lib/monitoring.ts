// Shared Sentry settings for the browser, Node and edge runtimes.
//
// Sentry stays completely off unless NEXT_PUBLIC_SENTRY_DSN is set, so local dev and any
// deploy without the variable behave exactly as before. NEXT_PUBLIC_* values are inlined at
// build time, so the DSN must be in the server's .env when `npm run build` runs.
import type { BrowserOptions } from "@sentry/nextjs";

// Matches this site's `key` in the content-hub (Nexus2) Sites collection, so incidents can be
// linked back to the right tenant in the IT Monitoring section.
export const SITE_KEY = "wheelchair";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

// Never report from a developer PC. `npm run build && npm start` on localhost is a production
// build too, so NODE_ENV alone doesn't catch it: drop browser events from local/LAN addresses.
// (Browser only: on the server the request host can be the proxy's localhost.)
const LOCAL_HOST = /^(localhost|0\.0\.0\.0|\[::1\]|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|[\w-]+\.local)$/i;
// Only our own domain (and its subdomains) reports. Copies of the site on other domains
// (scraper / mirror proxies, e.g. www.wheelchairtaxisydney-srp.com.au) load our real bundle and
// send their fake-browser errors here.
const OWN_HOST = /(^|\.)wheelchairtaxisydney\.com\.au$/i;
// Search-engine crawlers and headless test browsers: their failures aren't customer problems.
const BOT_UA = /bot\b|crawl|spider|slurp|lighthouse|headless|bingpreview|facebookexternalhit/i;

function dropEvent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const host = window.location.hostname;
    return LOCAL_HOST.test(host) || !OWN_HOST.test(host) || BOT_UA.test(navigator.userAgent || "");
  } catch {
    return false;
  }
}

export const sentryOptions = {
  dsn,
  // Only production builds report. `next dev` on a developer PC (localhost) used to send its
  // hot-reload and half-loaded-page errors into the same project as real visitors.
  enabled: Boolean(dsn) && process.env.NODE_ENV === "production",
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || "production",
  // Free plan: errors only. Performance tracing and session replay draw on separate quotas
  // (and replay would record customers filling in booking forms), so both stay off.
  tracesSampleRate: 0,
  // Sentry 11 collects request bodies, cookies, headers and query strings by default. Turn all
  // of that off: booking forms carry customer names, phone numbers and addresses.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { allow: ["user-agent", "content-type", "referer"] }, response: false },
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
  },
  initialScope: { tags: { site: SITE_KEY } },
  beforeSend: (event) => (dropEvent() ? null : event),
  ignoreErrors: [
    // Visitor left / bot cut the connection while React streamed the page (RSC "Connection closed.",
    // Node "destination stream closed early"). The page itself is fine.
    /Connection closed\.?$/,
    /The destination stream closed early/,
    // Next.js router rejects with this when a newer navigation starts before the last one finished.
    /Route change cancelled/,
    // Microsoft Safe Links / Defender scanner's own injected script (see Outlook email links).
    /Object Not Found Matching Id:\d+, MethodName:\w+, ParamCount:\d+/,
  ],
} satisfies BrowserOptions;
