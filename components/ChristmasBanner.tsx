import Link from "next/link";
import { FaPhoneAlt, FaWhatsapp } from "react-icons/fa";
import { showChristmasBanner } from "@/lib/christmas";
import { siteConfig } from "@/lib/siteConfig";

const PAGE = "/christmas-wheelchair-taxi-sydney/";

export default function ChristmasBanner() {
  if (!showChristmasBanner()) return null;
  return (
    <section className="wt-xmas" aria-labelledby="xmas-title">
      <div className="container">
        <h2 id="xmas-title">Christmas Day Wheelchair Taxi Bookings 2026</h2>
        <p>
          Christmas lunch, family gathering, aged care visit or airport transfer?{" "}
          <Link href={PAGE}>Book a Christmas Day wheelchair taxi in Sydney</Link> for Friday 25 or Saturday 26 December.
          Online bookings need at least 30 minutes&apos; notice.
        </p>
        <div className="wt-xmas-actions">
          <Link href={`${PAGE}#tiptop-booking-form`} className="wt-btn wt-btn-primary">Book Christmas Day Taxi</Link>
          {/* Plain link: the homepage swaps to the quote form on hashchange, which <Link> does not fire. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/#wcb-booking-form" className="wt-btn wt-btn-outline-inverted">Get a Quote</a>
          <a href={`tel:${siteConfig.phoneIntl}`} className="wt-btn wt-btn-outline-inverted">
            <FaPhoneAlt aria-hidden="true" /> Call 02 9669 9390
          </a>
          <a href={siteConfig.whatsapp} target="_blank" rel="noreferrer" className="wt-btn wt-btn-outline-inverted">
            <FaWhatsapp aria-hidden="true" /> Book via WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
