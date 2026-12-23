/** Checks that carry no points: Rajju, Vedha, Mahendra and Stree Deergha. */
import { type Placement, countFrom } from '../engine/zodiac.ts';
import { MAHENDRA_COUNTS, VEDHA_PAIRS, rajjuOf } from './tables/shared.ts';

export interface ExtraKootas {
  rajju: { bride: number; groom: number; same: boolean };
  vedha: { afflicted: boolean };
  mahendra: { count: number; good: boolean };
  /** Raman wants the groom's star beyond the 9th from the bride's; some accept beyond the 7th. */
  streeDeergha: { count: number; level: 'good' | 'partial' | 'low' };
}

export function extraKootas(bride: Placement, groom: Placement): ExtraKootas {
  const count = countFrom(bride.nakshatra, groom.nakshatra, 27);
  const [rb, rg] = [rajjuOf(bride.nakshatra), rajjuOf(groom.nakshatra)];
  return {
    rajju: { bride: rb, groom: rg, same: rb === rg },
    vedha: {
      afflicted: VEDHA_PAIRS.some(
        ([a, b]) => (a === bride.nakshatra && b === groom.nakshatra) || (b === bride.nakshatra && a === groom.nakshatra),
      ),
    },
    mahendra: { count, good: (MAHENDRA_COUNTS as readonly number[]).includes(count) },
    streeDeergha: { count, level: count > 9 ? 'good' : count > 7 ? 'partial' : 'low' },
  };
}
