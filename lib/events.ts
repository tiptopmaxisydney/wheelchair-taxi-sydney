import { cmsFindMany, mapMedia } from "./cmsClient";
import { siteConfig } from "./siteConfig";

/** Event transport pages (/events/<slug>/) from the content-hub `event-pages` collection. The hub only ever returns approved ones. */
export type EventDestination = { label: string; address: string; lat: number; lng: number; note?: string };
export type EventPage = {
  slug: string;
  updatedAt?: string;
  eventName: string;
  eventKind: "event" | "public-holiday";
  annual: boolean;
  startDate: string;
  endDate: string;
  timeNote?: string;
  eventStatus: "scheduled" | "postponed" | "cancelled";
  statusNote?: string;
  venueName?: string;
  venueAddress?: string;
  organiserName?: string;
  sourceUrl: string;
  sourceCheckedAt?: string;
  destinations: EventDestination[];
  metaTitle: string;
  metaDescription: string;
  h1: string;
  heroDescription: string;
  image: { src: string; alt: string };
  contentSections: { heading: string; paragraphs: string[]; bulletList: string[] }[];
  faq: { question: string; answer: string }[];
  relatedLinks: { icon: string; title: string; description: string; href: string }[];
  noindex: boolean;
};

type Text = { text: string }[];
type CmsEventPage = Omit<EventPage, "image" | "contentSections" | "noindex"> & {
  image?: unknown;
  indexOverride?: string;
  contentSections?: { heading: string; paragraphs?: Text; bulletList?: Text }[];
};

function mapEvent(doc: CmsEventPage): EventPage {
  const image = mapMedia(doc.image);
  return {
    ...doc,
    annual: Boolean(doc.annual),
    destinations: doc.destinations ?? [],
    image: { src: image.url, alt: image.alt },
    contentSections: (doc.contentSections ?? []).map((s) => ({
      heading: s.heading,
      paragraphs: (s.paragraphs ?? []).map((p) => p.text),
      bulletList: (s.bulletList ?? []).map((b) => b.text),
    })),
    faq: doc.faq ?? [],
    relatedLinks: (doc.relatedLinks ?? []).map((l) => ({ ...l, icon: l.icon || "🚕" })),
    noindex: doc.indexOverride === "forceNoindex",
  };
}

export async function getEventPages(): Promise<EventPage[]> {
  try {
    const docs = await cmsFindMany<CmsEventPage>("event-pages");
    return docs.map(mapEvent).sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch (error) {
    // The hub doesn't have this collection until it is deployed. Any other failure is rethrown so the
    // last good page stays up instead of turning into "not found".
    if (error instanceof Error && error.message.endsWith("(404)")) return [];
    throw error;
  }
}

export async function getEventPage(slug: string): Promise<EventPage | undefined> {
  return (await getEventPages()).find((e) => e.slug === slug);
}

/** Today's date in Sydney, YYYY-MM-DD. */
export function sydneyToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const isFinished = (e: Pick<EventPage, "endDate">, today = sydneyToday()) => e.endDate < today;
/** Shown on /events/ and offered for booking: going ahead and not over yet. */
export const isUpcoming = (e: Pick<EventPage, "endDate" | "eventStatus">, today = sydneyToday()) => e.eventStatus === "scheduled" && !isFinished(e, today);
/** Yearly events keep their search listing between years; one-off events drop out once they're over. */
export const isEventIndexable = (e: EventPage, today = sydneyToday()) => !e.noindex && e.eventStatus !== "cancelled" && (e.annual || !isFinished(e, today));

/** "Tuesday 26 January 2027" or "Friday 28 May to Saturday 19 June 2027". */
export function formatEventDates(e: Pick<EventPage, "startDate" | "endDate">): string {
  const fmt = (iso: string, year: boolean) =>
    new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}) })
      .format(new Date(`${iso}T00:00:00Z`))
      .replace(",", "");
  if (e.startDate === e.endDate) return fmt(e.startDate, true);
  return `${fmt(e.startDate, e.startDate.slice(0, 4) !== e.endDate.slice(0, 4))} to ${fmt(e.endDate, true)}`;
}

/** Query the booking form reads to fill in the destination, plus the date when the event is on one day only. */
export function bookingQuery(e: Pick<EventPage, "startDate" | "endDate">, d: EventDestination): string {
  const q = new URLSearchParams({ dropoff: d.address, dropoff_lat: String(d.lat), dropoff_lng: String(d.lng) });
  if (e.startDate === e.endDate) q.set("date", e.startDate);
  return `?${q}`;
}

/** schema.org Event. Names the real organiser and links to their page; carries no ticket offer, because we don't sell any. */
export function eventJsonLd(e: EventPage, url: string) {
  if (e.eventKind !== "event" || !e.venueName || !e.venueAddress) return null;
  const status = { scheduled: "EventScheduled", postponed: "EventPostponed", cancelled: "EventCancelled" }[e.eventStatus];
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.eventName,
    startDate: e.startDate,
    endDate: e.endDate,
    eventStatus: `https://schema.org/${status}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.venueName, address: { "@type": "PostalAddress", streetAddress: e.venueAddress, addressLocality: "Sydney", addressRegion: "NSW", addressCountry: "AU" } },
    ...(e.organiserName ? { organizer: { "@type": "Organization", name: e.organiserName, url: e.sourceUrl } } : {}),
    sameAs: e.sourceUrl,
    subjectOf: { "@type": "WebPage", "@id": url, publisher: { "@id": `${siteConfig.url}/#organization` } },
  };
}
