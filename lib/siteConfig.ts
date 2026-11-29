export const siteConfig = {
  // Registered business name - the primary visible brand. The domain and email keep the
  // "Wheelchair Taxi Sydney" search name, exposed to search engines as alternateName.
  name: "Accessible Wheelchair Transport Sydney",
  searchName: "Accessible Wheelchair Transport Sydney",
  legalName: "Accessible Wheelchair Transport Sydney",
  url: "https://wheelchairtaxisydney.com.au",
  description:
    "Accessible Wheelchair Transport Sydney provides safe, reliable wheelchair accessible transport - including wheelchair taxi bookings - for airport, hospital, aged care and NDIS travel across Sydney.",
  phoneLocal: "0296699390",
  phoneLocalDisplay: "(02) 9669 9390",
  phoneIntl: "+61296699390",
  phoneIntlDisplay: "+61 2 9669 9390",
  email: "bookings@wheelchairtaxisydney.com.au",
  whatsapp: "https://wa.me/+61410025786",
  googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
  googleAdsId: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "",
  social: {
    facebook: "https://www.facebook.com/profile.php?id=61594635390653",
    youtube: "https://www.youtube.com/channel/UCgHnPRVHFJXdR6gWBuskwDQ",
    linkedin: "https://www.linkedin.com/company/tiptoptransport/",
  },
  apps: {
    appStore: "https://apps.apple.com/us/app/wheelchair-transport-sydney/id6821632067",
    playStore: "https://play.google.com/store/apps/details?id=com.wheelchairtaxisydney.ride",
  },
  address: {
    street: "16/2A",
    locality: "Liverpool",
    region: "NSW",
    postcode: "2170",
    country: "AU",
  },
  // Sibling brands under the same TipTop Transport Solutions entity - linked via sameAs in the
  // Organization schema (app/layout.tsx) so search/AI systems can connect them as one business.
  siblingBrands: {
    tiptopMaxiSydney: "https://tiptopmaxisydney.com.au",
    babySeatTaxiSydney: "https://babyseattaxisydney.com.au",
    tiptopRideBooking: "https://bookings.tiptopride.com.au",
  },
} as const;
