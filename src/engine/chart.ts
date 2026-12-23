import { type AyanamsaId, meanAyanamsa } from './ayanamsa.ts';
import { VISIBLE_GRAHAS, ascendant, skyAt } from './ephemeris.ts';
import { type Graha, type Placement, countFrom, placeLongitude } from './zodiac.ts';

export type NodeType = 'mean' | 'true';

export interface ChartOptions {
  ayanamsa: AyanamsaId;
  node: NodeType;
}

export const DEFAULT_OPTIONS: ChartOptions = { ayanamsa: 'lahiri', node: 'mean' };

export interface GrahaPlacement extends Placement {
  retrograde: boolean;
  /** Whole-sign house from Lagna, 1..12. */
  house: number;
}

export interface Chart {
  utcMs: number;
  lat: number;
  lon: number;
  /** Mean ayanamsa in degrees. */
  ayanamsa: number;
  lagna: Placement;
  grahas: Record<Graha, GrahaPlacement>;
}

export function computeChart(
  utcMs: number, lat: number, lon: number, options: ChartOptions = DEFAULT_OPTIONS,
): Chart {
  const sky = skyAt(utcMs);
  const ayanamsa = meanAyanamsa(sky.T, options.ayanamsa);
  // Apparent longitudes carry nutation, so the ayanamsa taken from them must too.
  const apparent = ayanamsa + sky.nutation;
  const lagna = placeLongitude(ascendant(sky, lat, lon) - apparent);
  const grahas = {} as Record<Graha, GrahaPlacement>;
  const put = (graha: Graha, longitude: number, retrograde: boolean) => {
    const p = placeLongitude(longitude);
    grahas[graha] = { ...p, retrograde, house: countFrom(lagna.rashi, p.rashi, 12) };
  };
  for (const g of VISIBLE_GRAHAS) put(g, sky.longitude[g] - apparent, sky.retrograde[g]);
  const rahu = options.node === 'mean' ? sky.meanNode - ayanamsa : sky.trueNode - apparent;
  put('rahu', rahu, true);
  put('ketu', rahu + 180, true);
  return { utcMs, lat, lon, ayanamsa, lagna, grahas };
}
