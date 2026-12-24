import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaPhoneAlt, FaWhatsapp } from "react-icons/fa";
import Faq from "@/components/home/Faq";
import RelatedLinks from "@/components/service/RelatedLinks";
import JsonLd from "@/components/JsonLd";
import TiptopBookingWidget from "@/booking-widget/components/TiptopBookingWidget";
import { webPageJsonLd, breadcrumbJsonLd, faqPageJsonLd, serviceJsonLd } from "@/lib/jsonld";
import { siteConfig } from "@/lib/siteConfig";

const SLUG = "christmas-wheelchair-taxi-sydney";
const URL = `${siteConfig.url}/${SLUG}/`;
const META_TITLE = "Christmas Day Wheelchair Taxi Sydney 2026 | Book Now";
const META_DESCRIPTION =
  "Book wheelchair-accessible transport in Sydney this Christmas Day. Arrange family visits, aged care pickups, airport transfers and return trips. Call 02 9669 9390.";
const IMAGE = "/images/space-for-carers-and-family-members.webp";

export const metadata: Metadata = {
  title: { absolute: META_TITLE },
  description: META_DESCRIPTION,
  alternates: { canonical: `/${SLUG}/` },
  robots: { index: true, follow: true },
  openGraph: { title: META_TITLE, description: META_DESCRIPTION, url: URL, type: "website", images: [IMAGE] },
};

const surcharges = [
  { day: "Christmas Day, Friday 25 December 2026", rate: "40% holiday surcharge" },
  { day: "Boxing Day, Saturday 26 December 2026", rate: "40% holiday surcharge" },
  { day: "New Year's Eve, Thursday 31 December 2026", rate: "50% holiday surcharge" },
];

// Answers follow Nexus pricing, the booking form's rules and the approved wording on the NDIS, aged care and
// airport pages. Don't add an availability or price promise here that operations hasn't confirmed.
const faqs = [
  {
    question: "Are wheelchair taxis available on Christmas Day in Sydney?",
    answer:
      "Yes. We take wheelchair accessible bookings for Christmas Day, 25 December 2026, across Sydney. Each trip depends on a suitable vehicle being available at your time, so book online or call 02 9669 9390 to check.",
  },
  {
    question: "How can I book a wheelchair taxi for 25 December 2026?",
    answer:
      "Use the booking form on this page: enter the pickup, drop-off, date and time, choose the wheelchair vehicle and see the fare before you pay. You can also call 02 9669 9390 or message us on WhatsApp.",
  },
  {
    question: "How early should I book Christmas wheelchair transport? Are last-minute bookings available?",
    answer:
      "Book as soon as you know your times, especially for powered wheelchairs. Online bookings need at least 30 minutes' notice. For a last-minute trip, call 02 9669 9390 so the team can check which vehicles are free.",
  },
  {
    question: "How much does a wheelchair taxi cost on Christmas Day?",
    answer:
      "The fare depends on distance, tolls and the number of wheelchairs, plus a 40% holiday surcharge on 25 and 26 December. The booking form shows the full price, with the surcharge included, before you pay.",
  },
  {
    question: "Can you collect a passenger from an aged care facility on Christmas Day?",
    answer:
      "Yes. Give us the facility's name, the entrance to use, the wheelchair type and a contact at the facility. Please ask staff to have the resident ready at the pickup time. Drivers don't provide clinical care or lift passengers.",
  },
  {
    question: "Can I book a return wheelchair transfer on Christmas Day?",
    answer:
      "Yes. Choose a return trip in the booking form and enter the time you want to leave the lunch or gathering. Booking both legs together means the trip home is already arranged.",
  },
  {
    question: "Can passengers remain seated in their wheelchairs?",
    answer:
      "In many cases, yes, as long as the wheelchair fits the vehicle and can be secured safely. Tell us the wheelchair's width, length, height and approximate weight so we can check.",
  },
  {
    question: "Can you accommodate electric and powered wheelchairs?",
    answer:
      "Many powered wheelchairs fit our accessible vehicles. Choose the wheelchair type when booking and add the measurements in the notes, or call us if the chair is large or heavy.",
  },
  {
    question: "Can family members and carers travel together with the passenger?",
    answer:
      "Yes, where there are enough seats. The number of seats depends on the vehicle and how many wheelchairs are on board, so enter everyone who is travelling when you book.",
  },
  {
    question: "Can I book a wheelchair airport transfer on Christmas Day?",
    answer:
      "Yes, to and from Sydney Airport's domestic and international terminals. Add your flight number, luggage and wheelchair details when you book.",
  },
  {
    question: "Do you provide transport for NDIS participants on Christmas Day?",
    answer:
      "Yes, for eligible self-managed and plan-managed participants, subject to their funding arrangements. We are not an NDIS-registered provider and we don't accept NSW TTSS vouchers or smartcards.",
  },
  {
    question: "What payment methods are accepted, and what if I cancel?",
    answer:
      "Online bookings are paid by card. For other payment methods, ask the booking team before you travel. Christmas Day trips cancelled any time before pickup are refunded at 50%, and no-shows are not refunded.",
  },
];

const related = [
  { icon: "🏡", title: "Aged Care Transport", description: "Pickups from aged care homes and retirement villages.", href: "/aged-care-transport-sydney/" },
  { icon: "✈️", title: "Sydney Airport Wheelchair Taxi", description: "Domestic and international terminal transfers.", href: "/wheelchair-taxi-airport-sydney/" },
  { icon: "🔋", title: "Electric Wheelchair Transport", description: "Vehicles for larger powered wheelchairs.", href: "/wheelchair-taxi-for-electric-wheelchairs/" },
  { icon: "🤝", title: "NDIS Transport", description: "For self-managed and plan-managed participants.", href: "/ndis-transport-sydney/" },
  { icon: "🏥", title: "Hospital Transport", description: "Appointments, admissions and discharge.", href: "/hospital-transport-sydney/" },
  { icon: "🌊", title: "Northern Beaches Wheelchair Taxi", description: "Manly, Dee Why, Mona Vale and nearby.", href: "/northern-beaches-wheelchair-taxi/" },
];

export default function ChristmasWheelchairTaxiPage() {
  return (
    <>
      <JsonLd data={webPageJsonLd({ url: URL, name: META_TITLE, description: META_DESCRIPTION })} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: `${siteConfig.url}/` },
          { name: "Christmas Wheelchair Taxi Sydney", url: URL },
        ])}
      />
      <JsonLd data={serviceJsonLd({ name: "Christmas Day Wheelchair Taxi Sydney", description: META_DESCRIPTION, url: URL })} />
      <JsonLd data={faqPageJsonLd(faqs)} />

      <section className="wt-page-hero">
        <div className="container">
          <div className="wt-page-hero-inner">
            <nav className="wt-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link> / Christmas Wheelchair Taxi
            </nav>
            <h1>Book a Wheelchair Accessible Taxi in Sydney on Christmas Day 2026</h1>
            <p>
              Wheelchair taxis can be booked for Christmas Day, Friday 25 December 2026, anywhere in Sydney. See the full
              fare online before you pay, or call us to check which vehicles are free.
            </p>
            <div className="wt-page-hero-actions">
              <a href="#tiptop-booking-form" className="wt-btn wt-btn-primary">Book Christmas Day Taxi</a>
              <a href={`tel:${siteConfig.phoneIntl}`} className="wt-btn wt-btn-outline-inverted">
                <FaPhoneAlt aria-hidden="true" /> Call 02 9669 9390
              </a>
              <a href={siteConfig.whatsapp} target="_blank" rel="noreferrer" className="wt-btn wt-btn-outline-inverted">
                <FaWhatsapp aria-hidden="true" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="wt-section" id="tiptop-booking-form">
        <div className="container">
          <h2>See Your Christmas Fare and Book</h2>
          <p className="wt-nb-lede">Online bookings need at least 30 minutes&apos; notice. Need a car sooner? Call 02 9669 9390.</p>
          <TiptopBookingWidget />
        </div>
      </section>

      <section className="wt-section on-light">
        <div className="container">
          <h2>Christmas, Boxing Day and New Year Surcharges</h2>
          <p className="wt-nb-lede">
            The holiday surcharge is added to the normal fare. The price in the booking form already includes it.
          </p>
          <div className="wt-nb-table-wrap">
            <table className="wt-nb-table">
              <thead>
                <tr>
                  <th scope="col">Travel date</th>
                  <th scope="col">Surcharge</th>
                </tr>
              </thead>
              <tbody>
                {surcharges.map((row) => (
                  <tr key={row.day}>
                    <th scope="row">{row.day}</th>
                    <td>{row.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="wt-section">
        <div className="container">
          <div className="wt-split">
            <div className="wt-split-media">
              <Image src={IMAGE} alt="Inside a wheelchair accessible van with seats for carers and family" width={600} height={400} loading="lazy" />
            </div>
            <div className="wt-split-body">
              <h2>Getting to Christmas Lunch and Back</h2>
              <p>
                Most Christmas trips are two short ones: from home or an aged care facility to the family lunch, then back
                in the afternoon. Book them together as a return trip so the ride home is settled before the day starts.
              </p>
              <h3>Collecting someone from aged care</h3>
              <p>
                Tell us which entrance to use and who to call at the facility. If the resident needs signing out, let the
                staff know your pickup time, as many homes run fewer staff on public holidays.
              </p>
              <h3>Flying on Christmas Day</h3>
              <p>
                We go to and from Sydney Airport&apos;s domestic and international terminals. If you have asked your airline
                for wheelchair assistance, allow time to meet their staff at check-in.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="wt-section on-light">
        <div className="container">
          <h2>What to Tell Us When You Book</h2>
          <ul className="wt-nb-lede">
            <li>Pickup and drop-off addresses, and the return time if you need one</li>
            <li>How many wheelchairs, and whether each is manual, electric or a mobility scooter</li>
            <li>Width, length, height and approximate weight for a large or powered chair</li>
            <li>Whether the passenger will stay seated in the wheelchair</li>
            <li>Carers and family travelling, plus luggage and any child seats</li>
          </ul>
          <h2>Where We Go in Sydney</h2>
          <p className="wt-nb-lede">
            Sydney CBD, Parramatta, Liverpool, Blacktown, Penrith, Campbelltown, Bankstown, Canterbury, the North Shore,
            Northern Beaches, Eastern Suburbs, Sutherland Shire and Sydney Airport.
          </p>
          <p className="wt-nb-lede">
            This is a pre-booked transport service, not an ambulance or clinical patient transport. In an emergency, call 000.
          </p>
        </div>
      </section>

      <Faq title="Christmas Day Wheelchair Taxi Questions" columns={[faqs.slice(0, 6), faqs.slice(6)]} />
      <RelatedLinks title="More Wheelchair Transport in Sydney" items={related} />
    </>
  );
}
