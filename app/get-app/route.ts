import { randomBytes } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { APP_PROMO_SITE, getAppPromo } from "@/lib/appPromo";
import { siteConfig } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

// Target of the app-download QR code: phones go straight to their store, anything else to the app
// section on the homepage. A QR scan is counted as an app download click (Nexus › App Promotion).
export async function GET(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  const store = /iPhone|iPad|iPod/i.test(ua) ? "ios" : /Android/i.test(ua) ? "android" : null;
  const promo = await getAppPromo();
  const target = store === "ios" ? promo.app_store_url : store === "android" ? promo.play_store_url : `${siteConfig.url}/#app-promo`;

  const root = process.env.NEXT_PUBLIC_API_ROOT;
  if (root && req.nextUrl.searchParams.get("src") === "qr") {
    await fetch(`${root}website-monitoring/events`, {
      method: "POST",
      headers: { "content-type": "text/plain", "user-agent": ua },
      body: JSON.stringify({
        session_id: `qr${randomBytes(10).toString("hex")}`,
        site: APP_PROMO_SITE,
        events: [{ event: "app_download_click", props: { placement: "qr", store: "qr" }, path: "/get-app/", at: Date.now() }],
      }),
      signal: AbortSignal.timeout(1500),
    }).catch(() => {});
  }
  return NextResponse.redirect(target, 302);
}
