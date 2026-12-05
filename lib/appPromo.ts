import QRCode from "qrcode";
import { siteConfig } from "@/lib/siteConfig";

// "Download the TipTop Ride App, save X% on your first ride" campaign. Everything (on/off, discount,
// text, store links, which placements show) comes from Nexus › Marketing Centre › App Promotion through
// GET app-promotion/public. Off by default: nothing shows until management switches it on, except
// in preview (open any page with ?app_promo=preview; ?app_promo=off ends the preview).

export const APP_PROMO_SITE = "wheelchairtaxisydney.com.au";
export type AppPromoPlacement = "home_banner" | "home_section" | "booking" | "confirmation" | "footer" | "mobile_banner";

export type AppPromo = {
  active: boolean;
  discount_percent: number;
  headline: string;
  subheadline: string;
  body: string;
  cta_label: string;
  app_name: string; // this website's app (Wheelchair has its own)
  services: string[];
  terms: string;
  app_store_url: string;
  play_store_url: string;
  placements: Record<AppPromoPlacement, boolean>;
};

// Used for preview before the backend is deployed; never shown for real (active: false).
const FALLBACK: AppPromo = {
  active: false,
  discount_percent: 10,
  headline: "Download. Book. Save 10%!",
  subheadline: "Your first ride just got more affordable.",
  body: "Download the Wheelchair Transport Sydney app and enjoy 10% OFF your first ride compared to our website fares.",
  cta_label: "Download Now & Save 10%",
  app_name: "Wheelchair Transport Sydney app",
  services: ["Wheelchair Accessible Transfers", "Airport Transfers", "General Taxi Transfers"],
  terms: "First booking in the Wheelchair Transport Sydney app only, one per customer. Discount is off the website fare for the same trip.",
  app_store_url: "https://apps.apple.com/au/app/wheelchair-transport-sydney/id6821632067",
  play_store_url: "https://play.google.com/store/apps/details?id=com.wheelchairtaxisydney.ride",
  placements: { home_banner: true, home_section: true, booking: true, confirmation: true, footer: true, mobile_banner: true },
};

export async function getAppPromo(): Promise<AppPromo> {
  const root = process.env.NEXT_PUBLIC_API_ROOT;
  if (!root) return FALLBACK;
  try {
    // Re-read every 5 minutes, so switching it on/off in Nexus reaches the site without a deploy.
    const res = await fetch(`${root}app-promotion/public?site=${APP_PROMO_SITE}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return FALLBACK;
    const data = await res.json();
    return { ...FALLBACK, ...data, placements: { ...FALLBACK.placements, ...(data?.placements || {}) } };
  } catch {
    return FALLBACK;
  }
}

// QR for desktop visitors: /get-app/ sends phones to the right store and counts the scan.
export async function appQrSvg(): Promise<string> {
  return QRCode.toString(`${siteConfig.url}/get-app/?src=qr`, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#0d1b2e", light: "#ffffff" },
  });
}
