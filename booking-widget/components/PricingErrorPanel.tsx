"use client";

import React, { useEffect, useState } from "react";
import { siteConfig } from "@/lib/siteConfig";
import { PRICING_RETRY_EVENT, PRICING_STATUS_EVENT, PricingStatus, track } from "@/booking-widget/utils/monitor";

// Shown on step 2 when vehicle prices couldn't be loaded: a clear message, Retry, and ways to
// still book (call, WhatsApp, email a quote request) with a short reference the team can look up
// in Nexus › Website Monitoring. The journey details stay filled in — Retry re-sends the same request.
export default function PricingErrorPanel() {
  const [status, setStatus] = useState<PricingStatus>({ state: "idle" });
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    const on = (e: Event) => setStatus((e as CustomEvent<PricingStatus>).detail);
    window.addEventListener(PRICING_STATUS_EVENT, on);
    return () => window.removeEventListener(PRICING_STATUS_EVENT, on);
  }, []);

  if (status.state !== "failed") return null;
  const ref = status.ref;

  const retry = () => {
    const n = retries + 1;
    setRetries(n);
    track("booking_retry_clicked", { retry_count: n, ref });
    window.dispatchEvent(new CustomEvent(PRICING_RETRY_EVENT));
  };
  const quoteHref = `mailto:${siteConfig.email}?subject=${encodeURIComponent(`Quote request${ref ? ` – ref ${ref}` : ""}`)}&body=${encodeURIComponent("Hi, I couldn't get a price online. Please send me a fixed fare for:\n\nPickup:\nDrop-off:\nDate & time:\nPassengers & luggage:\n")}`;

  return (
    <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600" aria-hidden="true">!</span>
        <div className="min-w-0 flex-1">
          <p className="m-0 font-semibold text-[#0d1b2e]">We couldn&apos;t load prices just now</p>
          <p className="m-0 mt-1 text-sm text-slate-600">
            Your journey details are saved. Please try again — or contact our booking team and we&apos;ll give you a fixed fare straight away.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={retry} className="rounded-full border-0 bg-[#f5a623] px-5 py-2 text-sm font-semibold text-white hover:opacity-90">
              Try again
            </button>
            <a
              href={`tel:${siteConfig.phoneLocal}`}
              onClick={() => track("support_clicked", { channel: "phone", ref })}
              className="rounded-full border border-[#0d1b2e] px-4 py-2 text-sm font-semibold text-[#0d1b2e] no-underline hover:bg-slate-50"
            >
              Call {siteConfig.phoneLocalDisplay}
            </a>
            <a
              href={siteConfig.whatsapp}
              target="_blank"
              rel="noreferrer"
              onClick={() => track("support_clicked", { channel: "whatsapp", ref })}
              className="rounded-full border border-[#0d1b2e] px-4 py-2 text-sm font-semibold text-[#0d1b2e] no-underline hover:bg-slate-50"
            >
              WhatsApp
            </a>
            <a
              href={quoteHref}
              onClick={() => track("manual_quote_clicked", { channel: "email", ref })}
              className="rounded-full border border-[#0d1b2e] px-4 py-2 text-sm font-semibold text-[#0d1b2e] no-underline hover:bg-slate-50"
            >
              Request a quote by email
            </a>
          </div>
          {ref && <p className="m-0 mt-3 text-xs text-slate-500">Reference: <b className="text-slate-700">{ref}</b> — mention this if you contact us.</p>}
        </div>
      </div>
    </div>
  );
}
