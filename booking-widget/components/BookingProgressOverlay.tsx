"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Full-screen "please wait" shown after Book Now while the booking is saved and the secure
// payment window is prepared. Rendered on <body> (portal) so a transformed/animated ancestor
// can't pull it off-centre, and the page behind can't scroll or be clicked twice.

const MESSAGES = [
  "Saving your trip details…",
  "Checking your vehicle and fare…",
  "Preparing secure payment…",
];

export default function BookingProgressOverlay({ open }: { open: boolean }) {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => setMounted(true), []);

  // Cycle the reassurance line while waiting; stops on the last one.
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, MESSAGES.length - 1)), 1800);
    return () => {
      clearInterval(t);
      setStep(0);
    };
  }, [open]);

  // No scrolling the page behind while it shows.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label="Booking your ride"
      className="fixed inset-0 z-[3000] flex items-center justify-center bg-[#0d1b2e]/60 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[340px] rounded-2xl bg-white px-6 py-7 text-center shadow-2xl">
        <div className="relative mx-auto h-16 w-16">
          <span className="absolute inset-0 rounded-full border-4 border-solid border-[#1d69b4]/20" />
          <span className="absolute inset-0 animate-spin rounded-full border-4 border-solid border-transparent border-t-[#1d69b4]" />
          <span className="absolute inset-0 flex items-center justify-center text-2xl" aria-hidden="true">🚖</span>
        </div>
        <h3 className="mt-5 mb-1 text-lg font-semibold text-[#0d1b2e]">Booking your ride…</h3>
        <p className="mb-4 min-h-[1.25rem] text-sm text-slate-600">{MESSAGES[step]}</p>
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {MESSAGES.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all ${i <= step ? "w-6 bg-[#1d69b4]" : "w-3 bg-slate-200"}`} />
          ))}
        </div>
        <p className="mt-5 mb-0 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Please don&apos;t close or refresh this page.
        </p>
      </div>
    </div>,
    document.body,
  );
}
