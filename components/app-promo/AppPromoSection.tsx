"use client";

import { CheckIcon, PhoneIcon } from "./AppPromoIcons";
import type { ReactNode } from "react";
import { AppQr, StoreButtons, useAppPromo, useAppPromoView } from "./AppPromoProvider";

const money = (n: number) => `$${n.toFixed(2)}`;

// Homepage: the dedicated app section — offer, services, store buttons, QR for desktop, and a worked
// fare example (website fare → app fare) using the discount set in Nexus.
// fallback: what the site shows there while the campaign is off (e.g. its existing app section).
export default function AppPromoSection({ fallback = null }: { fallback?: ReactNode }) {
  const promo = useAppPromo("home_section");
  const ref = useAppPromoView<HTMLElement>("home_section", !!promo);
  if (!promo) return <>{fallback}</>;
  const example = 150;
  const saving = Math.round(example * promo.discount_percent) / 100;
  return (
    <section ref={ref} className="tt-app-section" id="app-promo" aria-labelledby="app-promo-title">
      <div className="container tt-app-section-grid">
        <div className="tt-app-section-copy">
          <span className="tt-app-eyebrow">
            <PhoneIcon /> {promo.app_name}
          </span>
          <h2 id="app-promo-title">{promo.headline}</h2>
          <p className="tt-app-lead">{promo.subheadline}</p>
          <p>{promo.body}</p>
          <ul className="tt-app-services">
            {promo.services.map((s) => (
              <li key={s}>
                <CheckIcon /> {s}
              </li>
            ))}
          </ul>
          <p className="tt-app-cta-label">{promo.cta_label}</p>
          <StoreButtons placement="home_section" appStore={promo.app_store_url} playStore={promo.play_store_url} />
          {promo.terms && <p className="tt-app-terms">{promo.terms}</p>}
        </div>

        <div className="tt-app-section-side">
          <div className="tt-app-fare-card">
            <div className="tt-app-fare-badge">{promo.discount_percent}% OFF your first ride</div>
            <table>
              <caption>Example fare</caption>
              <tbody>
                <tr>
                  <th scope="row">Website fare</th>
                  <td>{money(example)}</td>
                </tr>
                <tr className="tt-app-fare-discount">
                  <th scope="row">First app ride discount ({promo.discount_percent}%)</th>
                  <td>-{money(saving)}</td>
                </tr>
                <tr className="tt-app-fare-total">
                  <th scope="row">Your app fare</th>
                  <td>{money(example - saving)}</td>
                </tr>
              </tbody>
            </table>
            <p className="tt-app-fare-save">
              You save <strong>{money(saving)}</strong>
            </p>
          </div>
          <AppQr appName={promo.app_name} svg={promo.qrSvg} label="On a computer? Scan with your phone camera" />
        </div>
      </div>
    </section>
  );
}
