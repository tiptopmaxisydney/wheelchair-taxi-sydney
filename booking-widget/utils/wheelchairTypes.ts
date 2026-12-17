// Wheelchair Type Selection — the same 4 types, wording and check rules as Nexus
// (tipopride-backend src/booking/wheelchair-type.ts; GET booking/web/wheelchair-types).

export type WheelchairTypeKey = "manual_wheelchair" | "powered_wheelchair" | "large_powered_wheelchair" | "mobility_scooter";

export const WHEELCHAIR_TYPES: { key: WheelchairTypeKey; label: string; short: string; typical: string; needsCheck: boolean }[] = [
  { key: "manual_wheelchair", label: "Manual Wheelchair", short: "Self-propelled or pushed by a carer", typical: "Usually 60–70 cm wide, 12–20 kg", needsCheck: false },
  { key: "powered_wheelchair", label: "Powered Wheelchair", short: "Battery powered, joystick controlled", typical: "Usually 60–70 cm wide, 50–150 kg", needsCheck: false },
  { key: "large_powered_wheelchair", label: "Large Powered Wheelchair", short: "Heavy-duty, bariatric or tilt-in-space", typical: "Often 70 cm+ wide, 150 kg+", needsCheck: true },
  { key: "mobility_scooter", label: "Mobility Scooter", short: "3 or 4 wheels with handlebar steering", typical: "Usually 55–70 cm wide, 120–150 cm long", needsCheck: true },
];

export const WHEELCHAIR_CHECK_LIMITS = { width_cm: 70, length_cm: 125, height_cm: 140, weight_kg: 300 };

export const WHEELCHAIR_TYPE_REQUIRED_MESSAGE = "Please select the passenger's wheelchair type.";

export interface WheelchairDetails {
  width_cm?: number | null;
  length_cm?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  special_requirements?: string | null;
}

export const wheelchairImageUrl = (key: string) => `${process.env.NEXT_PUBLIC_API_ROOT || ""}booking/web/wheelchair-types/${key}.jpg`;

export const wheelchairTypeLabel = (key?: string | null) => WHEELCHAIR_TYPES.find((t) => t.key === key)?.label ?? null;

const num = (v: any) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** Same rules as the backend: why the team will confirm the vehicle fits before the trip. */
export function wheelchairCheckReasons(type?: string | null, d?: WheelchairDetails | null): string[] {
  const reasons: string[] = [];
  const t = WHEELCHAIR_TYPES.find((x) => x.key === type);
  if (t?.needsCheck) reasons.push(`${t.label} — our team will confirm the vehicle can carry and secure it`);
  const L = WHEELCHAIR_CHECK_LIMITS;
  const w = num(d?.width_cm), l = num(d?.length_cm), h = num(d?.height_cm), kg = num(d?.weight_kg);
  if (w != null && w > L.width_cm) reasons.push(`Width ${w} cm (over ${L.width_cm} cm)`);
  if (l != null && l > L.length_cm) reasons.push(`Length ${l} cm (over ${L.length_cm} cm)`);
  if (h != null && h > L.height_cm) reasons.push(`Height ${h} cm (over ${L.height_cm} cm)`);
  if (kg != null && kg > L.weight_kg) reasons.push(`Weight ${kg} kg with passenger (over ${L.weight_kg} kg)`);
  return reasons;
}

/** "L 118 × W 66 cm · 210 kg with passenger" — "" when nothing was given. */
export function wheelchairSizeText(d?: WheelchairDetails | null): string {
  if (!d) return "";
  const dims = [
    num(d.length_cm) != null ? `L ${num(d.length_cm)}` : null,
    num(d.width_cm) != null ? `W ${num(d.width_cm)}` : null,
    num(d.height_cm) != null ? `H ${num(d.height_cm)}` : null,
  ].filter(Boolean);
  return [dims.length ? `${dims.join(" × ")} cm` : null, num(d.weight_kg) != null ? `${num(d.weight_kg)} kg with passenger` : null]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Step 2 form values → the booking request fields. Only sent when the booking has wheelchairs
 * (the widget refuses to submit while any sent value is null, so nothing is sent otherwise).
 */
export function wheelchairRequestFields(values: any, wheelchairCount: number): { wheelchair_type?: string; wheelchair_details?: WheelchairDetails } {
  if (!(Number(wheelchairCount) > 0) || !values?.wheelchair_type) return {};
  const d = values?.wheelchair_details || {};
  const details: WheelchairDetails = {};
  (["width_cm", "length_cm", "height_cm", "weight_kg"] as const).forEach((k) => {
    const n = num(d[k]);
    if (n != null) details[k] = n;
  });
  const special = String(d.special_requirements ?? "").trim();
  if (special) details.special_requirements = special;
  return {
    wheelchair_type: String(values.wheelchair_type),
    ...(Object.keys(details).length ? { wheelchair_details: details } : {}),
  };
}
