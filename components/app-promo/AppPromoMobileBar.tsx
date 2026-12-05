"use client";

import { CloseIcon, PhoneIcon } from "./AppPromoIcons";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { phoneStore, trackAppClick, useAppPromo, useAppPromoView, type StoreKey } from "./AppPromoProvider";

const DISMISS_KEY = "tt_app_bar_dismissed";
const DISMISS_DAYS = 14;

// Phones only: a small dismissible "Get the app" bar above the bottom Call / WhatsApp / Book bar.
// Hidden while the booking form is on screen, on the thank-you page (it has its own card), and for
// 14 days after the customer closes it.
export default function AppPromoMobileBar() {
  const promo = useAppPromo("mobile_banner");
  const pathname = usePathname();
  const [store, setStore] = useState<StoreKey | null>(null);
  const [show, setShow] = useState(false);
  const ref = useAppPromoView<HTMLDivElement>("mobile_banner", show);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now();
    } catch {}
    const s = phoneStore();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device + dismissal are only known in the browser
    setStore(s);
    setShow(!!s && !dismissed);
  }, []);

  if (!promo || !show || !store || pathname?.startsWith("/thank-you")) return null;
  const href = store === "ios" ? promo.app_store_url : promo.play_store_url;
  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86400000));
    } catch {}
    setShow(false);
  };

  return (
    <div ref={ref} className="tt-app-mobile-bar" role="region" aria-label={`${promo.app_name} offer`}>
      <span className="tt-app-mobile-icon" aria-hidden="true">
        <PhoneIcon />
      </span>
      <span className="tt-app-mobile-copy">
        <strong>{promo.discount_percent}% off your first ride</strong>
        <span>in the {promo.app_name}</span>
      </span>
      <a href={href} target="_blank" rel="noreferrer" className="tt-app-mobile-get" onClick={() => trackAppClick("mobile_banner", store)}>
        Get app
      </a>
      <button type="button" className="tt-app-mobile-close" onClick={close} aria-label="Close app offer">
        <CloseIcon />
      </button>
    </div>
  );
}
