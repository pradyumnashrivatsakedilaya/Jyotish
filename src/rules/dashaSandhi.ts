/**
 * Dasha Sandhi between two people: mahadashas of both changing at nearly the same time.
 * Raman gives no rule. Six months is the usual South Indian window, twelve is reported
 * as Kerala practice.
 */
import { type DashaLord, type DashaPeriod, DASHA_YEAR_MS } from '../engine/dasha.ts';

export const LOOK_AHEAD_YEARS = 50;
const CLOSE_MS = DASHA_YEAR_MS / 2;
const NEAR_MS = DASHA_YEAR_MS;

export interface DashaChange {
  from: DashaLord;
  to: DashaLord;
  ms: number;
}

export interface SandhiPair {
  bride: DashaChange;
  groom: DashaChange;
  /** `close`: within 6 months. `near`: within 12. */
  level: 'close' | 'near';
}

/** Changes that have a name of their own in Karnataka. */
export type NamedJunction = 'kujaRahu' | 'rahuBrihaspati' | 'shukraAditya';
export function namedJunction({ from, to }: Pick<DashaChange, 'from' | 'to'>): NamedJunction | null {
  if (from === 'kuja' && to === 'rahu') return 'kujaRahu';
  if (from === 'rahu' && to === 'guru') return 'rahuBrihaspati';
  if (from === 'shukra' && to === 'ravi') return 'shukraAditya';
  return null;
}

export function dashaChanges(periods: readonly DashaPeriod[], fromMs: number, years = LOOK_AHEAD_YEARS): DashaChange[] {
  const until = fromMs + years * DASHA_YEAR_MS;
  return periods.slice(1)
    .map((p, i) => ({ from: periods[i].lord, to: p.lord, ms: p.startMs }))
    .filter((c) => c.ms >= fromMs && c.ms <= until);
}

export function dashaSandhi(
  bride: readonly DashaPeriod[], groom: readonly DashaPeriod[], fromMs: number,
): SandhiPair[] {
  const pairs: SandhiPair[] = [];
  const groomChanges = dashaChanges(groom, fromMs);
  for (const b of dashaChanges(bride, fromMs)) {
    for (const g of groomChanges) {
      const gap = Math.abs(b.ms - g.ms);
      if (gap <= NEAR_MS) pairs.push({ bride: b, groom: g, level: gap <= CLOSE_MS ? 'close' : 'near' });
    }
  }
  return pairs;
}
