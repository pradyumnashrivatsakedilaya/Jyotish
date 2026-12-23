/**
 * Parihara: conditions under which a tradition excuses a dosha.
 *
 * All of them are always evaluated. `PariharaPolicy` alone decides what they do:
 *   strict  the dosha stays flagged and the conditions are shown as notes (default)
 *   graded  any condition softens the dosha
 *   raman   Raman's own conditions remove it; rules only websites use do not
 * Points never change under any policy.
 */
import type { Placement } from '../engine/zodiac.ts';
import { countFrom } from '../engine/zodiac.ts';
import type { ExtraKootas } from './extraKootas.ts';
import { type KootaId, type KootaResult, maitriPoints } from './kootas.ts';
import type { KujaResult } from './kujaDosha.ts';
import { RASHI_LORD, nadiOfPada } from './tables/shared.ts';

export type PariharaPolicy = 'strict' | 'graded' | 'raman';
export const PARIHARA_POLICIES: readonly PariharaPolicy[] = ['strict', 'graded', 'raman'];
/** The published app always uses this one. */
export const DEFAULT_POLICY: PariharaPolicy = 'strict';

/** `raman`: read in the 1948 book. `vedastro`: from VedAstro's summary of it. `common`: websites only. */
export type RuleSource = 'raman' | 'vedastro' | 'common';

export const EXCUSE_SOURCE = {
  'nadi.rashiRajju': 'raman',
  'nadi.sameLord': 'raman',
  'nadi.friendlyLords': 'vedastro',
  'nadi.padaCount': 'raman',
  'nadi.sameRashiOtherStar': 'common',
  'nadi.sameStarOtherPada': 'common',
  'bhakoot.sameLord': 'raman',
  'bhakoot.friendlyLords': 'raman',
  'bhakoot.otherPada': 'vedastro',
  'gana.beyond14': 'vedastro',
  'gana.rashiLords': 'vedastro',
  'maitri.navamsaLords': 'raman',
  'maitri.opposite': 'raman',
  'rajju.fourGood': 'raman',
  'streeDeergha.rashiMaitri': 'raman',
  'kuja.withGuru': 'raman',
  'kuja.withChandra': 'raman',
  'kuja.guruInLagna': 'vedastro',
  'kuja.shukraInLagna': 'vedastro',
  'kuja.both': 'raman',
} as const satisfies Record<string, RuleSource>;
export type ExcuseId = keyof typeof EXCUSE_SOURCE;

export type DoshaState = 'active' | 'softened' | 'cancelled';

export function applyPolicy(excuses: readonly ExcuseId[], policy: PariharaPolicy): DoshaState {
  if (policy === 'strict' || excuses.length === 0) return 'active';
  if (policy === 'graded') return 'softened';
  return excuses.some((e) => EXCUSE_SOURCE[e] !== 'common') ? 'cancelled' : 'active';
}

export interface CoupleExcuses {
  nadi: ExcuseId[];
  bhakoot: ExcuseId[];
  gana: ExcuseId[];
  maitri: ExcuseId[];
  rajju: ExcuseId[];
  streeDeergha: ExcuseId[];
}

const when = (list: readonly (readonly [boolean, ExcuseId])[]): ExcuseId[] =>
  list.filter(([applies]) => applies).map(([, id]) => id);

/** Excuses are listed only for a check that did not pass. */
export function coupleExcuses(
  bride: Placement, groom: Placement, kootas: readonly KootaResult[], extra: ExtraKootas,
): CoupleExcuses {
  const koota = Object.fromEntries(kootas.map((k) => [k.id, k])) as Record<KootaId, KootaResult>;
  const [lordB, lordG] = [RASHI_LORD[bride.rashi], RASHI_LORD[groom.rashi]];
  const sameLord = lordB === lordG;
  const friendlyLords = !sameLord && maitriPoints(lordB, lordG) === 5;
  const rashiGood = koota.bhakoot.points === 7;
  const maitriGood = sameLord || friendlyLords;
  const count = countFrom(bride.rashi, groom.rashi, 12);

  return {
    // Raman p. 92: both in Madhya Nadi "under no circumstances", so nothing is offered then.
    nadi: koota.nadi.outcome !== 'nadi.same' ? [] : when([
      [rashiGood && !extra.rajju.same, 'nadi.rashiRajju'],
      [sameLord, 'nadi.sameLord'],
      [friendlyLords, 'nadi.friendlyLords'],
      [nadiOfPada(bride.padaIndex) !== nadiOfPada(groom.padaIndex), 'nadi.padaCount'],
      [bride.rashi === groom.rashi && bride.nakshatra !== groom.nakshatra, 'nadi.sameRashiOtherStar'],
      [bride.nakshatra === groom.nakshatra && bride.pada !== groom.pada, 'nadi.sameStarOtherPada'],
    ]),
    // The lords matter for how two different rashis stand to each other. A shared star that is
    // advised against has its own exception: different padas.
    bhakoot: koota.bhakoot.points > 0 ? [] : when([
      [koota.bhakoot.outcome === 'bhakoot.low' && sameLord, 'bhakoot.sameLord'],
      [koota.bhakoot.outcome === 'bhakoot.low' && friendlyLords, 'bhakoot.friendlyLords'],
      [koota.bhakoot.outcome === 'bhakoot.sameStar', 'bhakoot.otherPada'],
    ]),
    gana: koota.gana.outcome !== 'gana.rakshasaBride' ? [] : when([
      [countFrom(groom.nakshatra, bride.nakshatra, 27) > 14, 'gana.beyond14'],
      [[2, 12, 5, 9, 6, 8].includes(count) && maitriGood, 'gana.rashiLords'],
    ]),
    maitri: koota.maitri.points > 3 ? [] : when([
      [maitriPoints(RASHI_LORD[bride.navamsa], RASHI_LORD[groom.navamsa]) === 5, 'maitri.navamsaLords'],
      [count === 7, 'maitri.opposite'],
    ]),
    rajju: !extra.rajju.same ? [] : when([
      [maitriGood && rashiGood && koota.tara.points === 3 && extra.mahendra.good, 'rajju.fourGood'],
    ]),
    streeDeergha: extra.streeDeergha.level === 'good' ? [] : when([
      [rashiGood && maitriGood, 'streeDeergha.rashiMaitri'],
    ]),
  };
}

export function kujaExcuses(person: KujaResult, partner: KujaResult): ExcuseId[] {
  if (!person.present) return [];
  const own = person.counters.map((c) => `kuja.${c}` as const);
  return partner.present ? [...own, 'kuja.both'] : own;
}
