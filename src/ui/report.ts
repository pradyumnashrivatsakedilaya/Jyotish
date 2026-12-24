/** Everything the report shows, calculated in one go. */
import { type Chart, computeChart } from '../engine/chart.ts';
import { type Sensitivity, sensitivity } from '../engine/sensitivity.ts';
import { toUtcMs } from '../engine/time.ts';
import { type MatchResult, matchCharts, possibleResults, totalRange } from '../rules/match.ts';
import type { PariharaPolicy } from '../rules/parihara.ts';
import type { Result } from '../rules/verdict.ts';
import type { Couple } from '../share/link.ts';
import type { Birth } from './birth.ts';

export interface Person {
  birth: Birth;
  chart: Chart;
  /** What would change if the birth time were a few minutes off. */
  shifts: Sensitivity;
}

export interface Report {
  bride: Person;
  groom: Person;
  match: MatchResult;
  range: { min: number; max: number };
  /** Overall results that a birth time a few minutes off could give instead. */
  otherResults: Result[];
  couple: Couple;
  policy: PariharaPolicy;
  nowMs: number;
}

export function makeReport(couple: Couple, policy: PariharaPolicy, nowMs: number): Report {
  const person = (birth: Birth): Person => {
    const { lat, lon } = birth.place;
    const chart = computeChart(toUtcMs(birth.local, birth.offsetMin), lat, lon, couple.options);
    return { birth, chart, shifts: sensitivity(chart, couple.options) };
  };
  const [bride, groom] = [person(couple.bride), person(couple.groom)];
  const match = matchCharts(bride.chart, groom.chart, { policy, nowMs });
  const charts = [bride.chart, bride.shifts, groom.chart, groom.shifts] as const;
  return {
    bride, groom, couple, policy, nowMs, match,
    range: totalRange(...charts),
    otherResults: possibleResults(...charts, { policy, nowMs }).filter((r) => r !== match.verdict.result),
  };
}
