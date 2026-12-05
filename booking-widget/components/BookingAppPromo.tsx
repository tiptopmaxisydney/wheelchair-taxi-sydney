"use client";

import { PhoneIcon } from "@/components/app-promo/AppPromoIcons";
import { phoneStore, trackAppClick, useAppPromo, useAppPromoView } from "@/components/app-promo/AppPromoProvider";

// Booking form, vehicle step: a quiet one-line note under the vehicle list — the customer can keep
// booking here; with a selected fare it shows what this trip would cost in the app.
export default function BookingAppPromo({ fare }: { fare?: number | null }) {
  const promo = useAppPromo("booking");
  const ref = useAppPromoView<HTMLDivElement>("booking", !!promo);
  if (!promo) return null;
  const pct = promo.discount_percent;
  const saving = fare && fare > 0 ? Math.round(fare * pct) / 100 : null;
  const store = phoneStore();
  const href = store === "android" ? promo.play_store_url : promo.app_store_url;
  return (
    <div
      ref={ref}
      className="mb-[16px] flex flex-wrap items-center gap-x-[12px] gap-y-[8px] rounded-xl border-[1px] border-solid border-[color:var(--ap-soft-border)] bg-[color:var(--ap-soft)] px-[14px] py-[10px] text-[13px] text-[color:var(--ap-dark)]"
    >
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--ap-primary)] text-white" aria-hidden="true">
        <PhoneIcon />
      </span>
      <span className="min-w-[180px] flex-1 leading-snug">
        <strong>First time? Save {pct}% in the {promo.app_name}.</strong>{" "}
        {saving ? <>This trip would be <strong>${(fare! - saving).toFixed(2)}</strong> (save ${saving.toFixed(2)}).</> : <>Same fares, {pct}% off your first app ride.</>}
      </span>
      {store ? (
        <a href={href} target="_blank" rel="noreferrer" onClick={() => trackAppClick("booking", store)} className="rounded-full bg-[color:var(--ap-primary)] px-[12px] py-[6px] text-[12px] font-semibold text-white no-underline hover:bg-[color:var(--ap-primary-dark)]">
          Get the app
        </a>
      ) : (
        <span className="flex gap-[8px]">
          <a href={promo.app_store_url} target="_blank" rel="noreferrer" onClick={() => trackAppClick("booking", "ios")} className="rounded-full bg-[color:var(--ap-primary)] px-[12px] py-[6px] text-[12px] font-semibold text-white no-underline hover:bg-[color:var(--ap-primary-dark)]">
            App Store
          </a>
          <a href={promo.play_store_url} target="_blank" rel="noreferrer" onClick={() => trackAppClick("booking", "android")} className="rounded-full bg-[color:var(--ap-primary)] px-[12px] py-[6px] text-[12px] font-semibold text-white no-underline hover:bg-[color:var(--ap-primary-dark)]">
            Google Play
          </a>
        </span>
      )}
    </div>
  );
}
