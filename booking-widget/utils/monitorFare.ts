// The quoted fare of a vehicle card (for the "fare at risk" estimate in Nexus › Website Monitoring).
export const fareTotal = (v: any): number | undefined => {
  const n = Number(v?.total_payable);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined;
};
