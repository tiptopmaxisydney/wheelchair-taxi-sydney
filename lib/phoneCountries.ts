import countries from "@/booking-widget/utils/countryCode.json";

export type PhoneCountry = { code: string; name: string; dial: string };

export const DEFAULT_PHONE_COUNTRY = "AU";

// Countries sharing a code: the one picked when a number is typed with that code.
const MAIN_COUNTRIES = ["US", "RU", "NZ", "FK"];

export const PHONE_COUNTRIES: PhoneCountry[] = countries
  .map((c) => ({ code: c.code, name: c.name, dial: c.dial_code }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

/** "+61" for "AU". */
export function dialCodeFor(code: unknown): string | null {
  return PHONE_COUNTRIES.find((c) => c.code === code)?.dial ?? null;
}

/**
 * Splits a number typed (or autofilled) with its own country code, e.g. "+91 95108 03236" →
 * India + "95108 03236". Null when it has no "+" code we know. `current` is kept when it shares the code.
 */
export function splitInternational(typed: string, current: string): { code: string; number: string } | null {
  const value = typed.trim();
  if (!value.startsWith("+")) return null;
  const digits = value.replace(/\D/g, "");
  const dial = PHONE_COUNTRIES.map((c) => c.dial.slice(1))
    .filter((d) => digits.startsWith(d))
    .sort((a, b) => b.length - a.length)[0];
  if (!dial) return null;
  const matches = PHONE_COUNTRIES.filter((c) => c.dial === `+${dial}`);
  const country =
    matches.find((c) => c.code === current) ?? matches.find((c) => MAIN_COUNTRIES.includes(c.code)) ?? matches[0];
  // Drop the "+" and the code's digits, keeping the customer's own spacing for the rest.
  let left = dial.length;
  let i = 1;
  for (; i < value.length && left > 0; i++) if (/\d/.test(value[i])) left--;
  return { code: country.code, number: value.slice(i).replace(/^[\s\-.)]+/, "") };
}
