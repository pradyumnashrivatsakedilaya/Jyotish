/** Puts all checks together into one overall result: pass, pass with cautions, or fail. */
import type { DoshaState, ExcuseId } from './parihara.ts';

/** 18 of 36 is the usual pass mark. Raman's readable pages give no figure. */
export const PASS_MARK = 18;
export const GOOD_MARK = 25;
export type Band = 'low' | 'medium' | 'good';
export const bandOf = (total: number): Band =>
  total < PASS_MARK ? 'low' : total < GOOD_MARK ? 'medium' : 'good';

export type ConcernId =
  | 'score' | 'nadi' | 'bhakoot' | 'gana' | 'rajju' | 'vedha' | 'kujaBride' | 'kujaGroom' | 'dashaSandhi'
  /** The two animals are natural enemies; both rashi lords are enemies. */
  | 'yoni' | 'maitri';

export interface Concern {
  id: ConcernId;
  state: DoshaState;
  excuses: ExcuseId[];
}

/** `care` is still a pass, but something should be talked over with an astrologer first. Worst first. */
export const RESULTS = ['fail', 'care', 'pass'] as const;
export type Result = (typeof RESULTS)[number];

/** Everything that is checked, and the concerns each check can raise. */
const CHECKS = {
  score: ['score'], nadi: ['nadi'], bhakoot: ['bhakoot'], gana: ['gana'], rajju: ['rajju'], vedha: ['vedha'],
  kuja: ['kujaBride', 'kujaGroom'], dashaSandhi: ['dashaSandhi'], yoni: ['yoni'], maitri: ['maitri'],
} as const satisfies Record<string, readonly ConcernId[]>;
export type CheckId = keyof typeof CHECKS;

/**
 * These never fail a match on their own. Raman blames the fear of Kuja Dosha for "preventing
 * marriages otherwise very eligible" (p. 98). He gives no rule for Dasha Sandhi, and custom answers
 * it with a shanti. Hostile yonis and enemy lords he does say to avoid (pp. 83, 87), but they are
 * scored kootas, not doshas. What he says about each is in docs/RULES.md.
 */
const CARE_ONLY: readonly ConcernId[] = ['kujaBride', 'kujaGroom', 'dashaSandhi', 'yoni', 'maitri'];

/** What one concern means for the match. */
export function resultOf({ id, state }: Pick<Concern, 'id' | 'state'>): Result {
  if (state === 'cancelled') return 'pass';
  return state === 'softened' || CARE_ONLY.includes(id) ? 'care' : 'fail';
}

export interface Verdict {
  band: Band;
  result: Result;
  checks: { id: CheckId; result: Result }[];
  /** Everything that was found, including what the policy softened or cancelled. */
  concerns: Concern[];
  /** The match fails, but only because of doshas that have an exception. */
  excusable: boolean;
}

const worst = (results: readonly Result[]): Result => RESULTS.find((r) => results.includes(r)) ?? 'pass';

export function judge(total: number, concerns: Concern[]): Verdict {
  const checks = (Object.keys(CHECKS) as CheckId[]).map((id) => {
    const own: readonly ConcernId[] = CHECKS[id];
    return { id, result: worst(concerns.filter((c) => own.includes(c.id)).map(resultOf)) };
  });
  const failing = concerns.filter((c) => resultOf(c) === 'fail');
  return {
    band: bandOf(total),
    result: worst(checks.map((c) => c.result)),
    checks,
    concerns,
    excusable: failing.length > 0 && failing.every((c) => c.excuses.length > 0),
  };
}
