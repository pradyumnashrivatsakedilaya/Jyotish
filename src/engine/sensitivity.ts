/** What a small error in the birth time would change in one chart. */
import { type Chart, type ChartOptions, computeChart } from './chart.ts';

export const BIRTH_TIME_MARGIN_MIN = 5;

export interface Shifted {
  minutes: number;
  chart: Chart;
}

export type SensitiveField = 'rashi' | 'nakshatra' | 'pada' | 'lagna' | 'navamsaLagna';

export interface Sensitivity {
  shifted: Shifted[];
  /** Fields that differ from the entered time in at least one direction. */
  changes: SensitiveField[];
}

const readings = (c: Chart): Record<SensitiveField, number> => ({
  rashi: c.grahas.chandra.rashi,
  nakshatra: c.grahas.chandra.nakshatra,
  pada: c.grahas.chandra.padaIndex,
  lagna: c.lagna.rashi,
  navamsaLagna: c.lagna.navamsa,
});

export function sensitivity(chart: Chart, options: ChartOptions, minutes = BIRTH_TIME_MARGIN_MIN): Sensitivity {
  const shifted = [-minutes, minutes].map((m) => ({
    minutes: m,
    chart: computeChart(chart.utcMs + m * 60_000, chart.lat, chart.lon, options),
  }));
  const base = readings(chart);
  const changes = (Object.keys(base) as SensitiveField[]).filter((field) =>
    shifted.some((s) => readings(s.chart)[field] !== base[field]),
  );
  return { shifted, changes };
}
