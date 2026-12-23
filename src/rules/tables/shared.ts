/**
 * Tables that Raman and the common websites agree on.
 * rashi 0 = Mesha … 11 = Meena; nakshatra 0 = Ashwini … 26 = Revati.
 */
import type { VisibleGraha } from '../../engine/ephemeris.ts';

/** Lord of each rashi. */
export const RASHI_LORD: readonly VisibleGraha[] = [
  'kuja', 'shukra', 'budha', 'chandra', 'ravi', 'budha',
  'shukra', 'kuja', 'guru', 'shani', 'shani', 'guru',
];

/** Natural friendship. Raman, Muhurtha (1948), p. 86. Anyone not listed is neutral. */
export const FRIENDS: Record<VisibleGraha, readonly VisibleGraha[]> = {
  ravi: ['chandra', 'kuja', 'guru'],
  chandra: ['ravi', 'budha'],
  kuja: ['ravi', 'chandra', 'guru'],
  budha: ['ravi', 'shukra'],
  guru: ['ravi', 'chandra', 'kuja'],
  shukra: ['budha', 'shani'],
  shani: ['budha', 'shukra'],
};
export const ENEMIES: Record<VisibleGraha, readonly VisibleGraha[]> = {
  ravi: ['shani', 'shukra'],
  chandra: [],
  kuja: ['budha'],
  budha: ['chandra'],
  guru: ['budha', 'shukra'],
  shukra: ['ravi', 'chandra'],
  shani: ['ravi', 'chandra', 'kuja'],
};

/**
 * Graha Maitri points for a pair of feelings, one each way. Same lord counts as friends.
 * The same grid is printed by OnlineJyotish and used by PyJHora.
 */
export const MAITRI_POINTS = {
  'friend-friend': 5, 'friend-neutral': 4, 'neutral-neutral': 3,
  'enemy-friend': 1, 'enemy-neutral': 0.5, 'enemy-enemy': 0,
} as const;

/** 0 Deva, 1 Manushya, 2 Rakshasa. */
export const GANA = [
  0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0,
] as const;
/**
 * [bride][groom]. The direction follows Raman p. 186: a Rakshasa bride with a Deva or
 * Manushya groom is not advised, the reverse is passable. Matches Prokerala.
 */
export const GANA_POINTS = [[6, 5, 1], [6, 6, 0], [0, 0, 6]] as const;

/** 0 Adi (Vata), 1 Madhya (Pitta), 2 Antya (Shleshma). Raman pp. 91–92. */
const NADI_PATTERN = [0, 1, 2, 2, 1, 0] as const;
export const nadiOfStar = (nakshatra: number) => NADI_PATTERN[nakshatra % 6];
/** Raman p. 92: if the stars fail, Nadi may be counted again by pada, same pattern. */
export const nadiOfPada = (padaIndex: number) => NADI_PATTERN[padaIndex % 6];

/** 0 Pada, 1 Kati, 2 Nabhi, 3 Kantha, 4 Shiro. Raman p. 89. */
const RAJJU_PATTERN = [0, 1, 2, 3, 4, 3, 2, 1, 0] as const;
export const rajjuOf = (nakshatra: number) => RAJJU_PATTERN[nakshatra % 9];

/** Star pairs that afflict each other. Raman p. 90. Chitra has no partner. */
export const VEDHA_PAIRS = [
  [0, 17], [1, 16], [2, 15], [3, 14], [4, 22], [5, 21], [6, 20],
  [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
] as const;

/** Good counts from the bride's star to the groom's. Raman, via VedAstro. */
export const MAHENDRA_COUNTS = [4, 7, 10, 13, 16, 19, 22, 25] as const;

/**
 * Animal of each star: 0 Horse, 1 Elephant, 2 Sheep, 3 Serpent, 4 Dog, 5 Cat, 6 Rat,
 * 7 Cow, 8 Buffalo, 9 Tiger, 10 Deer, 11 Monkey, 12 Mongoose, 13 Lion.
 */
export const YONI = [
  0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1,
] as const;
/**
 * Points for each pair of animals. Sources differ on two cells: Horse–Deer (1 or 3) and
 * Lion–Buffalo (1 or 2). This table uses 3 and 1.
 */
const YONI_GRID = [
  '42232221013321',
  '24332222312320',
  '23421213312031',
  '33242111122202',
  '22124212210211',
  '22212402213321',
  '22111042222212',
  '12312224303221',
  '03312223412221',
  '11121120141121',
  '32220323214221',
  '33022322212432',
  '22301212222342',
  '10121121111224',
];
export const yoniPoints = (a: number, b: number): number => Number(YONI_GRID[a][b]);
