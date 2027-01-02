// Some customers' networks and ad blockers block the API's address (it runs on port 3000), so every
// price and address request failed and they couldn't book (Sentry "pricing failed (network)").
// When a direct request gets no answer at all, repeat it through this site's own address (the
// /tt-api rewrites in next.config), and keep using that for the rest of the visit.
const PROXY_ROOT = "/tt-api/";
// Must match the rewrites in next.config.
const PROXIED = /^(booking|vehicle|saved-address|coupon)\//;

// A phone that drops its connection for a moment fails both routes at once, so wait and ask once more.
const LAST_TRY_DELAY_MS = 1500;

let viaSite = false;

// No HTTP status = the request never got an answer. Timeouts are left out: the server was reached.
const isBlocked = (e: any) =>
  !e?.status && !e?.response && !e?.timeout && !(typeof navigator !== "undefined" && navigator.onLine === false);

// `retry: false` for requests that must never be sent twice (creating a booking): they follow the
// route the earlier price request settled on, but a failure is not repeated.
export async function withApiFallback<T>(
  apiRoot: string | undefined,
  path: string,
  send: (url: string) => Promise<T>,
  { retry = true }: { retry?: boolean } = {},
): Promise<T> {
  const direct = `${apiRoot}${path}`;
  if (typeof window === "undefined" || !PROXIED.test(path)) return send(direct);
  const proxied = `${PROXY_ROOT}${path}`;
  if (viaSite) return send(proxied);
  try {
    return await send(direct);
  } catch (error: any) {
    if (!retry || !isBlocked(error)) throw error;
    try {
      const result = await send(proxied);
      viaSite = true;
      return result;
    } catch (second: any) {
      const status = Number(second?.status) || 0;
      // A 4xx is the API's own answer; anything else means the API is really unreachable.
      if (status >= 400 && status < 500 && second?.response?.body?.error_code) {
        viaSite = true;
        throw second;
      }
      if (!isBlocked(second)) throw error;
      await new Promise((resolve) => setTimeout(resolve, LAST_TRY_DELAY_MS));
      return send(proxied);
    }
  }
}
