import type { Metadata } from "next";
import ServiceHero from "@/components/service/ServiceHero";
import RelatedLinks from "@/components/service/RelatedLinks";
import JsonLd from "@/components/JsonLd";
import { siteConfig } from "@/lib/siteConfig";
import { breadcrumbJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { formatEventDates, getEventPages, isUpcoming, type EventPage } from "@/lib/events";

export const revalidate = 3600;

const URL = `${siteConfig.url}/events/`;
const TITLE = "Accessible Event Transport Sydney | Wheelchair Taxis";
const DESCRIPTION = "Wheelchair accessible transport to Sydney events, with accessible drop-off points, facilities and dates in one place for passengers, carers and families.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: URL },
    // An empty list has nothing for search visitors.
    robots: { index: (await getEventPages()).some((e) => isUpcoming(e)), follow: true },
    openGraph: { title: TITLE, description: DESCRIPTION, url: URL, type: "website" },
  };
}

const card = (e: EventPage) => ({ icon: "📅", title: e.eventName, description: formatEventDates(e), href: `/events/${e.slug}/` });

export default async function EventsPage() {
  const all = await getEventPages();
  const events = all.filter((e) => isUpcoming(e));
  const past = all.filter((e) => !isUpcoming(e)).reverse();
  return (
    <>
      <JsonLd data={webPageJsonLd({ url: URL, name: TITLE, description: DESCRIPTION })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: `${siteConfig.url}/` }, { name: "Events", url: URL }])} />
      <ServiceHero eyebrow="Accessible events" title="Wheelchair Accessible Event Transport in Sydney" description="Accessible drop-off points and facilities differ at every event. Choose yours to see what the organiser provides and arrange a suitable vehicle." breadcrumbLabel="Events" />
      {events.length > 0 ? (
        <RelatedLinks eyebrow="What's on" title="Upcoming Events" items={events.map(card)} />
      ) : (
        <section className="wt-section on-light"><div className="container"><h2>Upcoming Events</h2><p>There are no events listed at the moment. New ones are added often, so please look again soon.</p></div></section>
      )}
      {past.length > 0 && <RelatedLinks eyebrow="Finished" title="Past Events" items={past.map(card)} />}
    </>
  );
}
