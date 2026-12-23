/**
 * The zodiac grid. One integer, the pada index 0..107, decides rashi, nakshatra,
 * pada and navamsa together, so they can never disagree with each other at a cusp.
 *
 * rashi 0 = Mesha … 11 = Meena; nakshatra 0 = Ashwini … 26 = Revati.
 */

export const GRAHAS = [
  'ravi', 'chandra', 'kuja', 'budha', 'guru', 'shukra', 'shani', 'rahu', 'ketu',
] as const;
export type Graha = (typeof GRAHAS)[number];

export interface Placement {
  /** Sidereal longitude, 0 to 360. */
  lon: number;
  /** Pada index, 0..107. Everything below is derived from it. */
  padaIndex: number;
  rashi: number;
  /** Degrees travelled inside the rashi, 0 to 30. */
  degree: number;
  nakshatra: number;
  /** 1 to 4. */
  pada: number;
  /** Rashi occupied in the navamsa (D9). */
  navamsa: number;
}

export const norm360 = (x: number): number => ((x % 360) + 360) % 360;

/** Splits a pada index into the units it determines. */
export function fromPadaIndex(p: number) {
  return { nakshatra: p >> 2, pada: (p & 3) + 1, rashi: Math.floor(p / 9), navamsa: p % 12 };
}

export function placeLongitude(longitude: number): Placement {
  const lon = norm360(longitude);
  const padaIndex = Math.min(107, Math.floor((lon * 3) / 10));
  const { nakshatra, pada, rashi, navamsa } = fromPadaIndex(padaIndex);
  return { lon, padaIndex, rashi, degree: Math.max(0, lon - rashi * 30), nakshatra, pada, navamsa };
}

/** Inclusive forward count, the way every koota counts: a sign or star from itself is 1. */
export const countFrom = (from: number, to: number, size: 12 | 27): number =>
  ((to - from + size) % size) + 1;
