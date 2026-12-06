"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { AppPromo, AppPromoPlacement } from "@/lib/appPromo";
import { track } from "@/booking-widget/utils/monitor";

type Ctx = { cfg: AppPromo | null; qrSvg: string; preview: boolean };
const AppPromoContext = createContext<Ctx>({ cfg: null, qrSvg: "", preview: false });
const PREVIEW_KEY = "tt_app_promo_preview";

export function AppPromoProvider({ cfg, qrSvg, children }: { cfg: AppPromo; qrSvg: string; children: ReactNode }) {
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("app_promo");
      if (q === "preview") sessionStorage.setItem(PREVIEW_KEY, "1");
      if (q === "off") sessionStorage.removeItem(PREVIEW_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount (sessionStorage isn't available on the server)
      setPreview(sessionStorage.getItem(PREVIEW_KEY) === "1");
    } catch {
      /* storage blocked: no preview */
    }
  }, []);
  return <AppPromoContext.Provider value={{ cfg, qrSvg, preview }}>{children}</AppPromoContext.Provider>;
}

// The campaign for one placement, or null when it shouldn't show there.
export function useAppPromo(placement: AppPromoPlacement) {
  const { cfg, qrSvg, preview } = useContext(AppPromoContext);
  if (!cfg || !(cfg.active || preview) || cfg.placements?.[placement] === false) return null;
  return { ...cfg, qrSvg, preview };
}

export type StoreKey = "ios" | "android";
export const phoneStore = (): StoreKey | null => {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : /Android/i.test(ua) ? "android" : null;
};

export const trackAppClick = (placement: AppPromoPlacement, store: StoreKey) => track("app_download_click", { placement, store });

// Counts one "promo seen" per placement per visit, when at least half of it is on screen.
export function useAppPromoView<T extends HTMLElement>(placement: AppPromoPlacement, enabled: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof IntersectionObserver === "undefined") return;
    const key = `tt_app_promo_seen_${placement}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        try {
          sessionStorage.setItem(key, "1");
        } catch {}
        track("app_promo_viewed", { placement });
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [placement, enabled]);
  return ref;
}

export function StoreButtons({ placement, appStore, playStore, small = false }: { placement: AppPromoPlacement; appStore: string; playStore: string; small?: boolean }) {
  return (
    <div className={`tt-app-stores${small ? " tt-app-stores-sm" : ""}`}>
      <a href={appStore} target="_blank" rel="noreferrer" onClick={() => trackAppClick(placement, "ios")} aria-label="Download on the App Store">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static badge, no resize needed */}
        <img src="/images/apple-store-logo.webp" alt="Download on the App Store" width={195} height={68} loading="lazy" />
      </a>
      <a href={playStore} target="_blank" rel="noreferrer" onClick={() => trackAppClick(placement, "android")} aria-label="Get it on Google Play">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static badge, no resize needed */}
        <img src="/images/google-store.webp" alt="Get it on Google Play" width={194} height={65} loading="lazy" />
      </a>
    </div>
  );
}

export function AppQr({ svg, label = "Scan to download", appName = "app" }: { svg: string; label?: string; appName?: string }) {
  if (!svg) return null;
  return (
    <div className="tt-app-qr">
      <div className="tt-app-qr-code" role="img" aria-label={`QR code to download the ${appName}`} dangerouslySetInnerHTML={{ __html: svg }} />
      {label && <span>{label}</span>}
    </div>
  );
}
