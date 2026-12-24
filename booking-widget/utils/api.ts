// Trimmed port of tiptopnextjs's src/utils/api.ts — same endpoints, same request
// plumbing (superagent + timezone header), same airport/Stripe/map constants. Only the
// `createBooking` namespace is kept: everything else in the source file (Auth, FILES,
// contentPages, homepage, Payment, Common, verify, token/setToken) is unused by the
// booking wizard, which is a guest checkout with no login.
import _superagent from "superagent";
import { withApiFallback } from "./apiFallback";
const SuperagentPromise = require("superagent-promise");
const superagent = SuperagentPromise(_superagent, global.Promise);

const API_ROOT = process.env.NEXT_PUBLIC_API_ROOT;

export const center = { lat: -33.947346, lng: 151.179428 }; // Sydney airport
export const country: "au" | "in" = "au";
export const STRIPE_ACCESS_KEY = process.env.NEXT_PUBLIC_STRIPE_KEY;

export const InternationalAirportAddress = {
  lat: -33.94973416240362,
  lng: 151.18162039220857,
  formattedAddress: "Rideshare Area (Near P7 Buildings) Sydney International Airport",
};

export const DomesticAirportAddress = {
  lat: -33.9399,
  lng: 151.1753,
  formattedAddress: "Green Priority Pickup Area (T2, T3), Sydney Domestic Airport",
};

// Kept only for structural parity with the source file — country is always "au" here,
// so this branch is never reached, but Step1JourneyDetails.tsx references it directly.
export const MohaliAirportAddress = {
  lat: 30.667767,
  lng: 76.786232,
  formattedAddress: "Mohali International Airport",
};

const responseBody = (res: any) => res.body;

const tokenPlugin = (req: any) => {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timeZone) {
    req.set("timezone", timeZone);
  }
};

const requests = {
  get: (url: string) =>
    withApiFallback(API_ROOT, url, (u) => superagent.get(u).use(tokenPlugin).then(responseBody)) as Promise<any>,
  post: (url: string, body: any, opts?: { retry?: boolean }) =>
    withApiFallback(API_ROOT, url, (u) => superagent.post(u, body).use(tokenPlugin).then(responseBody), opts) as Promise<any>,
  patch: (url: string, body: any) =>
    withApiFallback(API_ROOT, url, (u) => superagent.patch(u, body).use(tokenPlugin).then(responseBody)) as Promise<any>,
};

const createBooking = {
  getFormConfig: () => requests.get("booking/form-config"),
  getVehiclesTypesListing: () => requests.get("vehicle/active/vehicles"),
  // 30 s to start answering, 45 s overall: a hung request now fails (and shows the recovery panel)
  // instead of spinning forever.
  getVehiclesPricing: (data: Object = {}) =>
    withApiFallback(API_ROOT, "booking/web/vehicle/pricing", (u) =>
      superagent.post(u, data).use(tokenPlugin).timeout({ response: 30000, deadline: 45000 }).then(responseBody)) as Promise<any>,
  book: (data: Object = {}) => requests.post("booking/web/app", data, { retry: false }),
  getAirlines: () => requests.get("booking/web/airlines"),
  getAirports: () => requests.get("booking/web/airports"),
};

// Local-first address cache — same public/guest routes as tiptopnextjs's SavedAddress
// namespace, no auth needed since this is a guest checkout with no login.
export const SavedAddress = {
  search: (q: string) => requests.get(`saved-address/search/web?q=${encodeURIComponent(q)}`),
  resolve: (info: any) => requests.post(`saved-address/resolve/web`, info),
  markUsed: (id: string) => requests.patch(`saved-address/${id}/use`, {}),
};

const henceforthApi = {
  createBooking,
  SavedAddress,
};

export default henceforthApi;
