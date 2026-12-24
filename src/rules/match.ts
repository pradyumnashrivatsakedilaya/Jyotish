/** Puts two charts together. Returns codes and numbers only; words live in src/i18n. */
import type { Chart } from '../engine/chart.ts';
import { type Vimshottari, vimshottari } from '../engine/dasha.ts';
import type { Sensitivity } from '../engine/sensitivity.ts';
import { type SandhiPair, dashaSandhi } from './dashaSandhi.ts';
import { type ExtraKootas, extraKootas } from './extraKootas.ts';
import { type KootaResult, type SharedStar, scoreKootas, sharedStar } from './kootas.ts';
import { type KujaResult, kujaDosha } from './kujaDosha.ts';
import {
  type CoupleExcuses, type ExcuseId, type PariharaPolicy, DEFAULT_POLICY, applyPolicy, coupleExcuses,
  kujaExcuses,
} from './parihara.ts';
import { type Concern, type ConcernId, PASS_MARK, RESULTS, type Result, type Verdict, judge } from './verdict.ts';

export interface MatchResult {
  kootas: KootaResult[];
  total: number;
  /** Total under the method most websites use. */
  commonTotal: number;
  extra: ExtraKootas;
  excuses: CoupleExcuses;
  kuja: { bride: KujaResult; groom: KujaResult };
  dasha: { bride: Vimshottari; groom: Vimshottari; sandhi: SandhiPair[] };
  /** How Raman rates the star when both share it. */
  sharedStar: SharedStar | null;
  /** Same rashi with the bride's star first: Narada accepts it, Garga does not. */
  brideStarFirst: boolean;
  verdict: Verdict;
}

export interface MatchOptions {
  policy?: PariharaPolicy;
  /** Start of the Dasha Sandhi look-ahead. */
  nowMs?: number;
}

const sum = (list: readonly KootaResult[], pick: (k: KootaResult) => number) =>
  list.reduce((total, k) => total + pick(k), 0);

export const totalPoints = (bride: Chart, groom: Chart): number =>
  sum(scoreKootas(bride.grahas.chandra, groom.grahas.chandra), (k) => k.points);

/** Both charts as they are, and as they would be if either birth time were off by the margin that was tried. */
function shiftedPairs(bride: Chart, brideShifts: Sensitivity, groom: Chart, groomShifts: Sensitivity) {
  const all = (chart: Chart, s: Sensitivity) => [chart, ...s.shifted.map((x) => x.chart)];
  return all(bride, brideShifts).flatMap((b) => all(groom, groomShifts).map((g) => [b, g] as const));
}

/** Lowest and highest total such an error could give. */
export function totalRange(
  bride: Chart, brideShifts: Sensitivity, groom: Chart, groomShifts: Sensitivity,
): { min: number; max: number } {
  const totals = shiftedPairs(bride, brideShifts, groom, groomShifts).map(([b, g]) => totalPoints(b, g));
  return { min: Math.min(...totals), max: Math.max(...totals) };
}

/** Every overall result such an error could give. */
export function possibleResults(
  bride: Chart, brideShifts: Sensitivity, groom: Chart, groomShifts: Sensitivity, options: MatchOptions = {},
): Result[] {
  const found = shiftedPairs(bride, brideShifts, groom, groomShifts).map(([b, g]) => matchCharts(b, g, options).verdict.result);
  return RESULTS.filter((r) => found.includes(r));
}

export function matchCharts(bride: Chart, groom: Chart, options: MatchOptions = {}): MatchResult {
  const { policy = DEFAULT_POLICY, nowMs = Date.now() } = options;
  const [b, g] = [bride.grahas.chandra, groom.grahas.chandra];
  const kootas = scoreKootas(b, g);
  const extra = extraKootas(b, g);
  const excuses = coupleExcuses(b, g, kootas, extra);
  const kuja = { bride: kujaDosha(bride), groom: kujaDosha(groom) };
  const dashaBride = vimshottari(b.lon, bride.utcMs);
  const dashaGroom = vimshottari(g.lon, groom.utcMs);
  const sandhi = dashaSandhi(dashaBride.periods, dashaGroom.periods, nowMs);
  const total = sum(kootas, (k) => k.points);

  const concerns: Concern[] = [];
  const add = (found: boolean, id: ConcernId, list: ExcuseId[] = []) => {
    if (found) concerns.push({ id, excuses: list, state: applyPolicy(list, policy) });
  };
  const outcome = Object.fromEntries(kootas.map((k) => [k.id, k.outcome]));
  add(total < PASS_MARK, 'score');
  add(outcome.nadi !== 'nadi.good', 'nadi', excuses.nadi);
  add(kootas.some((k) => k.id === 'bhakoot' && k.points === 0), 'bhakoot', excuses.bhakoot);
  add(outcome.gana === 'gana.rakshasaBride', 'gana', excuses.gana);
  add(extra.rajju.same, 'rajju', excuses.rajju);
  add(extra.vedha.afflicted, 'vedha');
  add(kuja.bride.present, 'kujaBride', kujaExcuses(kuja.bride, kuja.groom));
  add(kuja.groom.present, 'kujaGroom', kujaExcuses(kuja.groom, kuja.bride));
  add(sandhi.some((s) => s.level === 'close'), 'dashaSandhi');
  add(outcome.yoni === 'yoni.hostile', 'yoni');
  add(outcome.maitri === 'maitri.enemies', 'maitri', excuses.maitri);

  return {
    kootas,
    total,
    commonTotal: sum(kootas, (k) => k.common),
    extra,
    excuses,
    kuja,
    dasha: { bride: dashaBride, groom: dashaGroom, sandhi },
    sharedStar: sharedStar(b, g),
    brideStarFirst: b.rashi === g.rashi && b.nakshatra < g.nakshatra,
    verdict: judge(total, concerns),
  };
}
