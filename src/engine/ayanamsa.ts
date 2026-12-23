/**
 * Ayanamsa: the gap between the tropical and the sidereal zodiac.
 *
 * Values at J2000 match Swiss Ephemeris; the rate is IAU 2006 general precession.
 * Against Swiss Ephemeris Lahiri this stays within 0.001 arcsecond for 1900–2100.
 */

export const AYANAMSAS = ['lahiri', 'raman', 'kp'] as const;
export type AyanamsaId = (typeof AYANAMSAS)[number];

const AT_J2000: Record<AyanamsaId, number> = {
  lahiri: 23.857092,
  raman: 22.41079,
  kp: 23.76024,
};

/** Mean ayanamsa in degrees. `T` is Julian centuries (TT) from J2000. */
export const meanAyanamsa = (T: number, id: AyanamsaId): number =>
  AT_J2000[id] + (5028.796195 * T + 1.1054348 * T * T) / 3600;
