/** Kuja Dosha for one person, after Raman, Muhurtha (1948), pp. 98–100. */
import type { Chart } from '../engine/chart.ts';
import { countFrom } from '../engine/zodiac.ts';
import { KUJA_EXEMPT, KUJA_HOUSES, KUJA_NEVER } from './tables/raman.ts';

/** From weakest to strongest, in Raman's order. */
export const KUJA_REFERENCES = ['lagna', 'chandra', 'shukra'] as const;
export type KujaReference = (typeof KUJA_REFERENCES)[number];

export interface KujaPoint {
  from: KujaReference;
  /** House of Kuja counted from the reference point. */
  house: number;
  /** `exempt`: the house counts, but not with Kuja in this rashi. */
  status: 'clear' | 'exempt' | 'dosha';
}

export interface KujaResult {
  /** Rashi that Kuja occupies. */
  rashi: number;
  points: KujaPoint[];
  present: boolean;
  /** Conditions Raman says work against it. */
  counters: ('withGuru' | 'withChandra' | 'guruInLagna' | 'shukraInLagna')[];
}

export function kujaStatus(house: number, rashi: number): KujaPoint['status'] {
  if (!(KUJA_HOUSES as readonly number[]).includes(house)) return 'clear';
  return KUJA_NEVER.includes(rashi) || KUJA_EXEMPT[house].includes(rashi) ? 'exempt' : 'dosha';
}

export function kujaDosha(chart: Chart): KujaResult {
  const { lagna, grahas } = chart;
  const rashi = grahas.kuja.rashi;
  const reference = { lagna, chandra: grahas.chandra, shukra: grahas.shukra };
  const points = KUJA_REFERENCES.map((from) => {
    const house = countFrom(reference[from].rashi, rashi, 12);
    return { from, house, status: kujaStatus(house, rashi) };
  });
  const present = points.some((p) => p.status === 'dosha');
  const counters: KujaResult['counters'] = [];
  if (present) {
    if (grahas.guru.rashi === rashi) counters.push('withGuru');
    if (grahas.chandra.rashi === rashi) counters.push('withChandra');
    if (grahas.guru.rashi === lagna.rashi) counters.push('guruInLagna');
    if (grahas.shukra.rashi === lagna.rashi) counters.push('shukraInLagna');
  }
  return { rashi, points, present, counters };
}
