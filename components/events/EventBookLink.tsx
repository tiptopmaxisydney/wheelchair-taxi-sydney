"use client";

import type { ReactNode } from "react";
import { recordSourcePage } from "@/booking-widget/utils/attribution";
import { trackEvent } from "@/lib/ga4";

/**
 * Fills this page's own booking form with the event's destination. The form reads the address bar, so
 * updating it in place keeps anything already typed.
 */
export default function EventBookLink({ query, className, children }: { query: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={`${query}#tiptop-booking-form`}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        // The booking is credited to this event page, not to a page clicked earlier in the visit.
        recordSourcePage();
        trackEvent("book_now_click", { source_page: window.location.pathname });
        window.history.replaceState(null, "", query);
        document.getElementById("tiptop-booking-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      {children}
    </a>
  );
}
