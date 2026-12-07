export const FOLLOW_UP_DAYS = 7;
/** Whole days since a YYYY-MM-DD date, or null when the date is missing or invalid. */
export function daysSince(date?: string): number | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(date + "T00:00:00Z"); if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 864e5));
}
