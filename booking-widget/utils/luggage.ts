// Luggage is mandatory: large suitcases, hand luggage and prams each need an explicit answer
// (0 counts), or the customer ticks "I have no luggage or prams". Untouched = null, never 0.

export const LUGGAGE_FIELDS = ["luggage", "handbags", "no_of_pram"] as const;
export type LuggageField = (typeof LUGGAGE_FIELDS)[number];

export const LUGGAGE_REQUIRED_MESSAGE =
  "Please tell us how much luggage you're bringing. Choose 0 if none, or tick 'I have no luggage or prams'.";

export const SPECIAL_REQUIRED_MESSAGE =
  "Please tell us if you need child seats, baby capsules or wheelchairs. Choose 0 if none, or tick 'No child seats, baby capsules or wheelchairs needed'.";

/** Special requirements this vehicle offers (only those are asked) must each be answered, or "none" ticked. */
export function isSpecialAnswered(values: Record<string, any> | undefined, shown: { seat: boolean; capsule: boolean; chair: boolean }): boolean {
  if (!values) return false;
  if (values.no_special) return true;
  return (!shown.seat || isAnswered(values.no_of_childseat))
    && (!shown.capsule || isAnswered(values.no_of_childcapsule))
    && (!shown.chair || isAnswered(values.no_of_wheelchair));
}

export const isAnswered = (v: unknown) => v !== null && v !== undefined && v !== "";

export function isLuggageAnswered(values: Record<string, any> | undefined): boolean {
  if (!values) return false;
  if (values.no_luggage) return true;
  return LUGGAGE_FIELDS.every((f) => isAnswered(values[f]));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "2 large · 1 hand · 1 pram", "No luggage" or null when not answered yet. */
export function luggageSummary(values: Record<string, any> | undefined): string | null {
  if (!values || !isLuggageAnswered(values)) return null;
  const large = Number(values.luggage) || 0;
  const hand = Number(values.handbags) || 0;
  const prams = Number(values.no_of_pram) || 0;
  if (!large && !hand && !prams) return "No luggage";
  return [
    large ? `${large} large` : null,
    hand ? `${hand} hand` : null,
    prams ? plural(prams, "pram") : null,
  ].filter(Boolean).join(" · ");
}
