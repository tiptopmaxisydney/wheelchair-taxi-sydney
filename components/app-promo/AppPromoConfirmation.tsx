"use client";

import { AppQr, StoreButtons, useAppPromo, useAppPromoView } from "./AppPromoProvider";

// Thank-you page: "next time, book in the app and save X%".
export default function AppPromoConfirmation() {
  const promo = useAppPromo("confirmation");
  const ref = useAppPromoView<HTMLDivElement>("confirmation", !!promo);
  if (!promo) return null;
  return (
    <div ref={ref} className="tt-app-confirm">
      <div className="tt-app-confirm-copy">
        <span className="tt-app-badge">{promo.discount_percent}% OFF</span>
        <h2>Next time, save {promo.discount_percent}% in the app</h2>
        <p>{promo.body}</p>
        <StoreButtons placement="confirmation" appStore={promo.app_store_url} playStore={promo.play_store_url} small />
        {promo.terms && <p className="tt-app-terms">{promo.terms}</p>}
      </div>
      <AppQr appName={promo.app_name} svg={promo.qrSvg} />
    </div>
  );
}
