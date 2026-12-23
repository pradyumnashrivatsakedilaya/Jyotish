/**
 * The method most websites use. Only its total is shown, as a comparison.
 * Reproduces all eight scores of Prokerala's sample report.
 */

/** Varna by element: Karka, Vrischika, Meena are 0 (highest). Order: 0, 1, 2, 3 as in raman.ts. */
export const commonVarna = (rashi: number): number => [1, 2, 3, 0][rashi % 4];

/**
 * Vashya group: 0 Chatushpada, 1 Nara, 2 Jalachara, 3 Vanachara, 4 Keeta.
 * Dhanu and Makara change group at 15 degrees.
 */
export function commonVashyaGroup(rashi: number, degree: number): number {
  if (rashi === 8) return degree < 15 ? 1 : 0;
  if (rashi === 9) return degree < 15 ? 0 : 2;
  return [0, 0, 1, 2, 3, 1, 1, 4, 1, 0, 1, 2][rashi];
}
/** [bride][groom] */
export const COMMON_VASHYA_POINTS = [
  [2, 1, 1, 0, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
] as const;

/** Tara: 1.5 points for each direction unless the count leaves 3, 5 or 7 over 9. */
export const commonTaraHalf = (count: number): number => ([3, 5, 7].includes(count % 9) ? 0 : 1.5);

/** Bhakoot: nothing for 2/12, 5/9 and 6/8, full points otherwise. */
export const commonBhakoot = (count: number): number => ([2, 12, 5, 9, 6, 8].includes(count) ? 0 : 7);
