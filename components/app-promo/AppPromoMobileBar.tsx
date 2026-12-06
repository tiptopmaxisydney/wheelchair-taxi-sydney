"use client";

import { ArrowDownIcon, CloseIcon, PhoneIcon } from "./AppPromoIcons";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  AppQr,
  phoneStore,
  StoreButtons,
  trackAppClick,
  useAppPromo,
  useAppPromoView,
  type StoreKey,
} from "./AppPromoProvider";

// Bottom app offer, closable on every device. Phones: a small "Get app" bar above the bottom
// Call / WhatsApp / Book bar, linking to the phone's own store. Desktop: a floating bar with the
// headline and both store buttons. Always shown at the bottom (also over the booking
// form); hidden on the thank-you page (it has its own card) and after the customer closes it — until the page is reloaded.
export default function AppPromoMobileBar() {
  const promo = useAppPromo("mobile_banner");
  const pathname = usePathname();
  const [store, setStore] = useState<StoreKey | null>(null);
  const [show, setShow] = useState(false);
  const [wide, setWide] = useState(false);
  const [qrOpen, setQrOpen] = useState(true);
  const ref = useAppPromoView<HTMLDivElement>("mobile_banner", show);

  // Layout follows the screen width (tablets and narrow windows included), not the device type.
  // The QR card is only for computers: phones/tablets (store known) already are the device.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 769px)");
    const sync = () => setWide(mq.matches);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device + width are only known in the browser
    setStore(phoneStore());
    sync();
    setShow(true);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Phones: lets the booking form lift its sticky Back / Next bar above this bar.
  const phoneBarOn =
    !!promo && show && !wide && !pathname?.startsWith("/thank-you");
  useEffect(() => {
    document.body.classList.toggle("tt-app-bar-on", phoneBarOn);
    return () => document.body.classList.remove("tt-app-bar-on");
  }, [phoneBarOn]);
  // The bar's real height (it differs by brand / app name), so the form's bar sits exactly above it.
  useEffect(() => {
    const el = ref.current;
    if (!phoneBarOn || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => document.body.style.setProperty("--tt-app-bar-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.body.style.removeProperty("--tt-app-bar-h");
    };
  }, [phoneBarOn, ref]);

  if (!promo || !show || pathname?.startsWith("/thank-you")) return null;
  const close = () => setShow(false);

  if (wide) {
    return (
      <>
        <div
          ref={ref}
          className={`tt-app-desktop-bar${!store && promo.qrSvg && qrOpen ? " has-qr" : ""}`}
          role="region"
          aria-label={`${promo.app_name} offer`}
        >
          <span className="tt-app-badge">{promo.discount_percent}% OFF</span>
          <span className="tt-app-desktop-copy">
            <strong>{promo.headline}</strong>
            <span>{promo.subheadline}</span>
          </span>
          <StoreButtons
            placement="mobile_banner"
            appStore={promo.app_store_url}
            playStore={promo.play_store_url}
            small
          />
          <a
            href={pathname === "/" ? "#app-promo" : "/#app-promo"}
            className="tt-app-desktop-more"
          >
            How it works <ArrowDownIcon />
          </a>
          {!store && promo.qrSvg && !qrOpen && (
            <button
              type="button"
              className="tt-app-desktop-qrbtn"
              onClick={() => setQrOpen(true)}
            >
              QR code
            </button>
          )}
          <button
            type="button"
            className="tt-app-desktop-close"
            onClick={close}
            aria-label="Close app offer"
          >
            <CloseIcon />
          </button>
        </div>
        {/* Keeps the end of the footer from sitting under the fixed bar. */}
        <div className="tt-app-desktop-spacer" aria-hidden="true" />
        {/* Outside the bar: the bar's transform would make position:fixed relative to it. */}
        {!store && promo.qrSvg && qrOpen && (
          <FloatingQr
            svg={promo.qrSvg}
            appName={promo.app_name}
            onClose={() => setQrOpen(false)}
          />
        )}
      </>
    );
  }
  // Phones go to their own store; anything else (a narrow desktop window) via /get-app.
  const href =
    store === "ios"
      ? promo.app_store_url
      : store === "android"
        ? promo.play_store_url
        : "/get-app/";

  return (
    <div
      ref={ref}
      className="tt-app-mobile-bar"
      role="region"
      aria-label={`${promo.app_name} offer`}
    >
      <span className="tt-app-mobile-icon" aria-hidden="true">
        <PhoneIcon />
      </span>
      <span className="tt-app-mobile-copy">
        <strong>{promo.discount_percent}% off your first ride</strong>
        <span>in the {promo.app_name}</span>
      </span>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="tt-app-mobile-get"
        onClick={() => store && trackAppClick("mobile_banner", store)}
      >
        Get app
      </a>
      <button
        type="button"
        className="tt-app-mobile-close"
        onClick={close}
        aria-label="Close app offer"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

// Desktop: "scan to download" QR card in the bottom-right corner, on the end of the bar. Drag it anywhere on screen;
// closing it leaves a "QR code" button in the bar. Position resets on reload.
function FloatingQr({
  svg,
  appName,
  onClose,
}: {
  svg: string;
  appName: string;
  onClose: () => void;
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const r = box.current!.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !box.current) return;
    const w = box.current.offsetWidth,
      h = box.current.offsetHeight;
    setPos({
      x: Math.min(
        Math.max(8, e.clientX - drag.current.dx),
        window.innerWidth - w - 8,
      ),
      y: Math.min(
        Math.max(8, e.clientY - drag.current.dy),
        window.innerHeight - h - 8,
      ),
    });
  };
  const onUp = () => {
    drag.current = null;
  };

  return (
    <div
      ref={box}
      className={`tt-app-float-qr${pos ? " is-moved" : ""}`}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      title="Drag to move"
    >
      <button
        type="button"
        className="tt-app-float-qr-close"
        onClick={onClose}
        aria-label="Hide QR code"
      >
        <CloseIcon />
      </button>
      <AppQr svg={svg} appName={appName} label="" />
    </div>
  );
}
