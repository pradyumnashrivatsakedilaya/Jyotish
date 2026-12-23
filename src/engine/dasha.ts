/** Vimshottari mahadasha: 120-year cycle, solar years of 365.25 days. */
import type { Graha } from './zodiac.ts';

export const DASHA_ORDER = [
  'ketu', 'shukra', 'ravi', 'chandra', 'kuja', 'rahu', 'guru', 'shani', 'budha',
] as const satisfies readonly Graha[];
export type DashaLord = (typeof DASHA_ORDER)[number];

export const DASHA_YEARS: Record<DashaLord, number> = {
  ketu: 7, shukra: 20, ravi: 6, chandra: 10, kuja: 7, rahu: 18, guru: 16, shani: 19, budha: 17,
};

export const DAY_MS = 86_400_000;
export const DASHA_YEAR_MS = 365.25 * DAY_MS;

export interface DashaPeriod {
  lord: DashaLord;
  startMs: number;
  endMs: number;
}

export interface DashaBalance {
  lord: DashaLord;
  /** Years of the first dasha still to run at birth. */
  totalYears: number;
  /** The same balance as almanacs print it: 12 months of 30 days, to the nearest day. */
  years: number;
  months: number;
  days: number;
}

export interface Vimshottari {
  balance: DashaBalance;
  /** From birth onwards; the first period starts at birth. */
  periods: DashaPeriod[];
}

export function vimshottari(moonLongitude: number, birthMs: number): Vimshottari {
  const position = (moonLongitude * 3) / 40; // in nakshatras
  const nakshatra = Math.min(26, Math.floor(position));
  const first = nakshatra % 9;
  const lord = DASHA_ORDER[first];
  const totalYears = (1 - (position - nakshatra)) * DASHA_YEARS[lord];

  const periods: DashaPeriod[] = [];
  let start = birthMs;
  // Two full cycles: more than any lifetime plus the look-ahead window.
  for (let i = 0; i < 18; i++) {
    const l = DASHA_ORDER[(first + i) % 9];
    const end = start + (i === 0 ? totalYears : DASHA_YEARS[l]) * DASHA_YEAR_MS;
    periods.push({ lord: l, startMs: start, endMs: end });
    start = end;
  }

  let days = Math.round(totalYears * 360);
  const years = Math.floor(days / 360);
  days -= years * 360;
  const months = Math.floor(days / 30);
  return { balance: { lord, totalYears, years, months, days: days - months * 30 }, periods };
}
