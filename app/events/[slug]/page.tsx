import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaPhoneAlt } from "react-icons/fa";
import Faq from "@/components/home/Faq";
import RelatedLinks from "@/components/service/RelatedLinks";
import EventBookLink from "@/components/events/EventBookLink";
import JsonLd from "@/components/JsonLd";
import TiptopBookingWidget from "@/booking-widget/components/TiptopBookingWidget";
import { siteConfig } from "@/lib/siteConfig";
import { breadcrumbJsonLd, faqPageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { bookingQuery, eventJsonLd, formatEventDates, getEventPage, getEventPages, isEventIndexable, isFinished, isUpcoming } from "@/lib/events";

// Rebuilt at least hourly, so a finished event changes over by itself.
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getEventPages()).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventPage((await params).slug);
  if (!event) return {};
  const url = `${siteConfig.url}/events/${event.slug}/`;
  return {
    title: { absolute: event.metaTitle },
    description: event.metaDescription,
    alternates: { canonical: url },
    robots: { index: isEventIndexable(event), follow: true },
    openGraph: { title: event.metaTitle, description: event.metaDescription, url, type: "article", images: [event.image.src] },
  };
}

export default async function EventTransportPage({ params }: Props) {
  const event = await getEventPage((await params).slug);
  if (!event) notFound();

  const url = `${siteConfig.url}/events/${event.slug}/`;
  const upcoming = isUpcoming(event);
  const finished = isFinished(event);
  const schema = eventJsonLd(event, url);
  const notice =
    event.eventStatus !== "scheduled"
      ? `${event.eventName} has been ${event.eventStatus}. ${event.statusNote ?? ""}`
      : finished
        ? `${event.eventName} has finished for this year.${event.annual ? " We'll update this page when the next dates are announced." : ""}`
        : null;
  const half = Math.ceil(event.faq.length / 2);

  return (
    <>
      <JsonLd data={webPageJsonLd({ url, name: event.metaTitle, description: event.metaDescription })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: `${siteConfig.url}/` }, { name: "Events", url: `${siteConfig.url}/events/` }, { name: event.eventName, url }])} />
      {schema && <JsonLd data={schema} />}
      {event.faq.length > 0 && <JsonLd data={faqPageJsonLd(event.faq)} />}

      <section className="wt-page-hero">
        <div className="container">
          <div className="wt-page-hero-inner">
            <nav className="wt-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link> / <Link href="/events/">Events</Link> / {event.eventName}
            </nav>
            <h1>{event.h1}</h1>
            <p>{event.heroDescription}</p>
            <div className="wt-page-hero-actions">
              {upcoming && event.destinations[0] && (
                <EventBookLink query={bookingQuery(event, event.destinations[0])} className="wt-btn wt-btn-primary">Book Transport</EventBookLink>
              )}
              <a href={`tel:${siteConfig.phoneIntl}`} className="wt-btn wt-btn-outline-inverted">
                <FaPhoneAlt aria-hidden="true" /> Call {siteConfig.phoneLocalDisplay}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="wt-section on-light">
        <div className="container">
          {notice && <p role="status" className="wt-nb-lede"><strong>{notice}</strong></p>}
          <h2>{event.eventName}: Dates and Location</h2>
          <ul className="wt-nb-lede">
            <li><strong>{finished ? "Last held" : "When"}:</strong> {formatEventDates(event)}</li>
            {event.timeNote && <li><strong>Times:</strong> {event.timeNote}</li>}
            {event.venueName && <li><strong>Where:</strong> {event.venueName}{event.venueAddress ? `, ${event.venueAddress}` : ""}</li>}
          </ul>
          <p className="wt-nb-lede">
            Arrangements can change. See the <a href={event.sourceUrl} target="_blank" rel="noreferrer">official event information</a> before
            you travel. We provide transport only and aren&apos;t connected with the organiser.
          </p>
        </div>
      </section>

      {upcoming && (
        <section className="wt-section" id="tiptop-booking-form">
          <div className="container">
            <h2>See Your Fare and Book</h2>
            {event.destinations.map((d) => (
              <div key={d.label} style={{ marginBottom: 20 }}>
                <p className="wt-nb-lede"><strong>{d.label}.</strong> {d.note}</p>
                <EventBookLink query={bookingQuery(event, d)} className="wt-btn wt-btn-primary">Use this drop-off</EventBookLink>
              </div>
            ))}
            <TiptopBookingWidget />
          </div>
        </section>
      )}

      {event.contentSections.map((section, i) => (
        <section className={`wt-section${i % 2 === 0 ? " on-light" : ""}`} key={section.heading}>
          <div className="container">
            <h2>{section.heading}</h2>
            {section.paragraphs.map((p) => <p className="wt-nb-lede" key={p}>{p}</p>)}
            {section.bulletList.length > 0 && <ul className="wt-nb-lede">{section.bulletList.map((b) => <li key={b}>{b}</li>)}</ul>}
          </div>
        </section>
      ))}

      {event.faq.length > 0 && <Faq columns={[event.faq.slice(0, half), event.faq.slice(half)]} />}
      {event.relatedLinks.length > 0 && <RelatedLinks title="More Accessible Transport" items={event.relatedLinks} />}
    </>
  );
}
