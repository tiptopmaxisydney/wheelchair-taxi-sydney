import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ServiceHero from "@/components/service/ServiceHero";
import RelatedLinks from "@/components/service/RelatedLinks";
import JsonLd from "@/components/JsonLd";
import { siteConfig } from "@/lib/siteConfig";
import { breadcrumbJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { formatEventDates, getEventPages, isUpcoming } from "@/lib/events";

export const revalidate = 3600;

const URL = `${siteConfig.url}/events/`;
const TITLE = "Accessible Event Transport Sydney | Wheelchair Taxis";
const DESCRIPTION = "Wheelchair accessible transport to Sydney events, with accessible drop-off points, facilities and dates in one place for passengers, carers and families.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, type: "website" },
};

export default async function EventsPage() {
  const events = (await getEventPages()).filter((e) => isUpcoming(e));
  if (!events.length) notFound();
  return (
    <>
      <JsonLd data={webPageJsonLd({ url: URL, name: TITLE, description: DESCRIPTION })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", url: `${siteConfig.url}/` }, { name: "Events", url: URL }])} />
      <ServiceHero eyebrow="Accessible events" title="Wheelchair Accessible Event Transport in Sydney" description="Accessible drop-off points and facilities differ at every event. Choose yours to see what the organiser provides and arrange a suitable vehicle." breadcrumbLabel="Events" />
      <RelatedLinks eyebrow="What's on" title="Upcoming Events" items={events.map((e) => ({ icon: "📅", title: e.eventName, description: formatEventDates(e), href: `/events/${e.slug}/` }))} />
    </>
  );
}
