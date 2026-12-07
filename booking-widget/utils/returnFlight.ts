import dayjs from "dayjs";

// Return Transfer Type (Dec 2026, same as Nexus): on an airport transfer with a return trip, the
// return leg gets its own Airport Pickup / Airport Drop-off and its own flight. The backend saves
// these on the return booking (return_* fields on booking/web/app) and never copies the outbound flight.

export type TransferPoint = "pickup" | "drop";

/** Form fields of the return leg's transfer + flight (all on the journey form). */
export const RETURN_FLIGHT_FORM_FIELDS = [
  "return_transfer_point",
  "return_airport_pickup_type",
  "return_airline",
  "return_flight_number",
  "return_flight_arrival_time",
  "return_flight_departure_time",
] as const;

export const oppositeTransferPoint = (point: unknown): TransferPoint | null =>
  point === "pickup" ? "drop" : point === "drop" ? "pickup" : null;

export const transferPointLabel = (point: unknown): string | undefined =>
  point === "pickup" ? "Airport Pickup" : point === "drop" ? "Airport Drop-off" : undefined;

const toMs = (v: any): number | null => (v ? dayjs(v).valueOf() : null);

/**
 * The return_* values sent with the booking. Empty unless it's an airport transfer with a return
 * trip and a return transfer type, so a one-way or general booking never carries stale values.
 */
export function returnFlightPayload(form: any, opts: { isReturnTrip: boolean; isAirportTransfer: boolean }): Record<string, any> {
  const point = form.getFieldValue("return_transfer_point");
  if (!opts.isReturnTrip || !opts.isAirportTransfer || (point !== "pickup" && point !== "drop")) return {};
  const isPickup = point === "pickup";
  const flightNumber = String(form.getFieldValue("return_flight_number") ?? "").trim().toUpperCase();
  return {
    return_transfer_point: point,
    return_airport_pickup_type: isPickup ? form.getFieldValue("return_airport_pickup_type") || null : null,
    return_airline_name: isPickup ? form.getFieldValue("return_airline") || null : null,
    return_flight_number: isPickup && flightNumber ? flightNumber : null,
    return_flight_arrival_time: isPickup ? toMs(form.getFieldValue("return_flight_arrival_time")) : null,
    // An airport pickup's booking time is read from arrival_date (same as the outbound leg).
    return_arrival_date: isPickup ? form.getFieldValue("return_scheduled_date") || null : null,
    return_flight_departure_time: isPickup ? null : toMs(form.getFieldValue("return_flight_departure_time")),
  };
}
