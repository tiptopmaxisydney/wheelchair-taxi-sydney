"use client";

import { AppQr, StoreButtons, useAppPromo } from "./AppPromoProvider";
import { siteConfig } from "@/lib/siteConfig";

// Footer "Download Our App": the offer + QR while the campaign runs, otherwise the plain store buttons.
// plain: show the store buttons while the campaign is off (sites whose footer always had them).
export default function FooterApps({ plain = true }: { plain?: boolean }) {
  const promo = useAppPromo("footer");
  if (!promo && !plain) return null;
  return (
    <div className={`tt-footer-apps${promo ? " tt-footer-apps-promo" : ""}`}>
      {promo ? (
        <div className="tt-footer-apps-offer">
          <div>
            <div className="tt-footer-apps-title">{promo.headline}</div>
            <p>{promo.body}</p>
            <StoreButtons placement="footer" appStore={promo.app_store_url} playStore={promo.play_store_url} />
          </div>
          <AppQr appName={promo.app_name} svg={promo.qrSvg} />
        </div>
      ) : (
        <>
          <div className="tt-footer-apps-title">Download Our App</div>
          <StoreButtons placement="footer" appStore={siteConfig.apps.appStore} playStore={siteConfig.apps.playStore} />
        </>
      )}
    </div>
  );
}
