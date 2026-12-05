"use client";

import { ArrowDownIcon } from "./AppPromoIcons";
import { StoreButtons, useAppPromo, useAppPromoView } from "./AppPromoProvider";

// Homepage: slim offer strip right under the hero, so it never sits between the customer and the
// booking form.
export default function AppPromoBanner() {
  const promo = useAppPromo("home_banner");
  const ref = useAppPromoView<HTMLElement>("home_banner", !!promo);
  if (!promo) return null;
  return (
    <section ref={ref} className="tt-app-banner" aria-label={`${promo.app_name} offer`}>
      <div className="container tt-app-banner-inner">
        <span className="tt-app-badge">{promo.discount_percent}% OFF</span>
        <div className="tt-app-banner-copy">
          <strong>{promo.headline}</strong>
          <span>{promo.subheadline}</span>
        </div>
        <StoreButtons placement="home_banner" appStore={promo.app_store_url} playStore={promo.play_store_url} small />
        <a href="#app-promo" className="tt-app-banner-more">
          How it works <ArrowDownIcon />
        </a>
      </div>
    </section>
  );
}
