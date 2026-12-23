/** Rules as B. V. Raman gives them in Muhurtha (1948 edition; page numbers are from it). */

/**
 * Varna of each rashi, p. 90: 0 Brahmin, 1 Kshatriya, 2 Vaishya, 3 Shudra.
 * Raman reads it as a grade of inner development. It has nothing to do with social caste.
 */
export const RAMAN_VARNA = [2, 3, 2, 0, 1, 3, 1, 0, 1, 3, 2, 0] as const;

/** Rashis amenable to each rashi, p. 88. */
export const RAMAN_VASHYA: readonly (readonly number[])[] = [
  [4, 7], [3, 6], [5], [7, 8], [6], [11, 2], [9, 5], [3], [11], [0, 10], [0], [9],
];

/** Stars Raman accepts or advises against when both partners share one. Via VedAstro. */
export const SHARED_STAR_APPROVED: readonly number[] = [3, 5, 9, 12, 15, 21, 25, 26];
export const SHARED_STAR_REJECTED: readonly number[] = [1, 8, 14, 17, 18, 22, 23, 24];

/** Houses of Kuja that cause Kuja Dosha, p. 98. The 1st house is not among them. */
export const KUJA_HOUSES = [2, 4, 7, 8, 12] as const;
/** Rashis in which Kuja causes none in that house, pp. 99–100. */
export const KUJA_EXEMPT: Readonly<Record<number, readonly number[]>> = {
  2: [2, 5], 4: [0, 7], 7: [3, 9], 8: [8, 11], 12: [1, 6],
};
/** Rashis in which Kuja causes none in any house, p. 100: Simha and Kumbha. */
export const KUJA_NEVER: readonly number[] = [4, 10];
