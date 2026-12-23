/** The eight kootas (36 points), scored Raman's way, with the common websites' score alongside. */
import type { VisibleGraha } from '../engine/ephemeris.ts';
import { type Placement, countFrom } from '../engine/zodiac.ts';
import {
  COMMON_VASHYA_POINTS, commonBhakoot, commonTaraHalf, commonVarna, commonVashyaGroup,
} from './tables/common.ts';
import { RAMAN_VARNA, RAMAN_VASHYA, SHARED_STAR_APPROVED, SHARED_STAR_REJECTED } from './tables/raman.ts';
import {
  ENEMIES, FRIENDS, GANA, GANA_POINTS, MAITRI_POINTS, RASHI_LORD, YONI, nadiOfStar, yoniPoints,
} from './tables/shared.ts';

export const KOOTA_MAX = {
  varna: 1, vashya: 2, tara: 3, yoni: 4, maitri: 5, gana: 6, bhakoot: 7, nadi: 8,
} as const;
export type KootaId = keyof typeof KOOTA_MAX;
export const KOOTAS = Object.keys(KOOTA_MAX) as KootaId[];
export const MAX_TOTAL = 36;

/** What each koota found. Every outcome has a sentence in both languages. */
export type KootaOutcome =
  | 'varna.good' | 'varna.low'
  | 'vashya.mutual' | 'vashya.groomAmenable' | 'vashya.brideAmenable' | 'vashya.none' | 'vashya.sameRashi'
  | 'tara.good' | 'tara.low'
  | 'yoni.same' | 'yoni.friendly' | 'yoni.neutral' | 'yoni.unfriendly' | 'yoni.hostile'
  | 'maitri.sameLord' | 'maitri.friends' | 'maitri.passable' | 'maitri.neutral' | 'maitri.strained' | 'maitri.enemies'
  | 'gana.same' | 'gana.compatible' | 'gana.rakshasaGroom' | 'gana.rakshasaBride'
  | 'bhakoot.good' | 'bhakoot.seventh' | 'bhakoot.sameRashi' | 'bhakoot.sameStar' | 'bhakoot.samePada' | 'bhakoot.low'
  | 'nadi.good' | 'nadi.same' | 'nadi.sameMadhya';

export interface KootaResult {
  id: KootaId;
  max: number;
  points: number;
  /** Points under the method most websites use. */
  common: number;
  outcome: KootaOutcome;
}

export type Feeling = 'friend' | 'neutral' | 'enemy';
export function feeling(from: VisibleGraha, to: VisibleGraha): Feeling {
  if (from === to || FRIENDS[from].includes(to)) return 'friend';
  return ENEMIES[from].includes(to) ? 'enemy' : 'neutral';
}

export function maitriPoints(a: VisibleGraha, b: VisibleGraha): number {
  const pair = [feeling(a, b), feeling(b, a)].sort().join('-') as keyof typeof MAITRI_POINTS;
  return MAITRI_POINTS[pair];
}

export type SharedStar = 'approved' | 'ordinary' | 'rejected';
export function sharedStar(bride: Placement, groom: Placement): SharedStar | null {
  if (bride.nakshatra !== groom.nakshatra) return null;
  if (SHARED_STAR_APPROVED.includes(bride.nakshatra)) return 'approved';
  return SHARED_STAR_REJECTED.includes(bride.nakshatra) ? 'rejected' : 'ordinary';
}

type Scored = readonly [points: number, common: number, outcome: KootaOutcome];

function varna(b: Placement, g: Placement): Scored {
  const good = RAMAN_VARNA[g.rashi] <= RAMAN_VARNA[b.rashi];
  const common = commonVarna(g.rashi) <= commonVarna(b.rashi) ? 1 : 0;
  return [good ? 1 : 0, common, good ? 'varna.good' : 'varna.low'];
}

function vashya(b: Placement, g: Placement): Scored {
  const common = COMMON_VASHYA_POINTS[commonVashyaGroup(b.rashi, b.degree)][commonVashyaGroup(g.rashi, g.degree)];
  if (b.rashi === g.rashi) return [0, common, 'vashya.sameRashi'];
  const groomAmenable = RAMAN_VASHYA[b.rashi].includes(g.rashi);
  const brideAmenable = RAMAN_VASHYA[g.rashi].includes(b.rashi);
  if (groomAmenable && brideAmenable) return [2, common, 'vashya.mutual'];
  if (groomAmenable) return [2, common, 'vashya.groomAmenable'];
  if (brideAmenable) return [2, common, 'vashya.brideAmenable'];
  return [0, common, 'vashya.none'];
}

function tara(b: Placement, g: Placement): Scored {
  const count = countFrom(b.nakshatra, g.nakshatra, 27);
  const good = (count % 9) % 2 === 0;
  const common = commonTaraHalf(count) + commonTaraHalf(countFrom(g.nakshatra, b.nakshatra, 27));
  return [good ? 3 : 0, common, good ? 'tara.good' : 'tara.low'];
}

function yoni(b: Placement, g: Placement): Scored {
  const points = yoniPoints(YONI[b.nakshatra], YONI[g.nakshatra]);
  const outcome = (['yoni.hostile', 'yoni.unfriendly', 'yoni.neutral', 'yoni.friendly', 'yoni.same'] as const)[points];
  return [points, points, outcome];
}

function maitri(b: Placement, g: Placement): Scored {
  const [lb, lg] = [RASHI_LORD[b.rashi], RASHI_LORD[g.rashi]];
  const points = maitriPoints(lb, lg);
  const outcome =
    lb === lg ? 'maitri.sameLord'
    : points === 5 ? 'maitri.friends'
    : points === 4 ? 'maitri.passable'
    : points === 3 ? 'maitri.neutral'
    : points === 0 ? 'maitri.enemies'
    : 'maitri.strained';
  return [points, points, outcome];
}

function gana(b: Placement, g: Placement): Scored {
  const [gb, gg] = [GANA[b.nakshatra], GANA[g.nakshatra]];
  const points = GANA_POINTS[gb][gg];
  const outcome =
    gb === gg ? 'gana.same' : gb === 2 ? 'gana.rakshasaBride' : gg === 2 ? 'gana.rakshasaGroom' : 'gana.compatible';
  return [points, points, outcome];
}

function bhakoot(b: Placement, g: Placement): Scored {
  const count = countFrom(b.rashi, g.rashi, 12);
  const common = commonBhakoot(count);
  if (count === 1) {
    if (b.padaIndex === g.padaIndex) return [0, common, 'bhakoot.samePada'];
    if (sharedStar(b, g) === 'rejected') return [0, common, 'bhakoot.sameStar'];
    return [7, common, 'bhakoot.sameRashi'];
  }
  if (count === 7) return [7, common, 'bhakoot.seventh'];
  return count > 7 ? [7, common, 'bhakoot.good'] : [0, common, 'bhakoot.low'];
}

function nadi(b: Placement, g: Placement): Scored {
  const [nb, ng] = [nadiOfStar(b.nakshatra), nadiOfStar(g.nakshatra)];
  if (nb !== ng) return [8, 8, 'nadi.good'];
  return [0, 0, nb === 1 ? 'nadi.sameMadhya' : 'nadi.same'];
}

const SCORERS: Record<KootaId, (b: Placement, g: Placement) => Scored> = {
  varna, vashya, tara, yoni, maitri, gana, bhakoot, nadi,
};

/** Scores all eight kootas from the two Moon placements. */
export function scoreKootas(bride: Placement, groom: Placement): KootaResult[] {
  return KOOTAS.map((id) => {
    const [points, common, outcome] = SCORERS[id](bride, groom);
    return { id, max: KOOTA_MAX[id], points, common, outcome };
  });
}
