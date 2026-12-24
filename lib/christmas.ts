// Christmas 2026 campaign. The banner removes itself after Boxing Day (Sydney time, UTC+11), so nobody has
// to take it down. Fares shown to customers always come from Nexus; the percentages below are the dated
// surcharges set there (checked 25 Dec 2026) and must be updated here if they change in Nexus.
const BANNER_ENDS = Date.parse("2026-12-27T00:00:00+11:00");

export const showChristmasBanner = () => Date.now() < BANNER_ENDS;

export const CHRISTMAS_UPDATED = "2026-12-25";
