/**
 * English text. The shape of this object is the contract: kn.ts is typed by it, so a
 * missing or extra entry in either language does not compile.
 */
import type { AyanamsaId } from '../engine/ayanamsa.ts';
import type { NodeType } from '../engine/chart.ts';
import type { SensitiveField } from '../engine/sensitivity.ts';
import type { Graha } from '../engine/zodiac.ts';
import type { NamedJunction } from '../rules/dashaSandhi.ts';
import type { ExtraKootas } from '../rules/extraKootas.ts';
import type { KootaId, KootaOutcome, SharedStar } from '../rules/kootas.ts';
import type { KujaPoint, KujaReference } from '../rules/kujaDosha.ts';
import type { DoshaState, ExcuseId, PariharaPolicy, RuleSource } from '../rules/parihara.ts';
import type { Band, ConcernId, Result } from '../rules/verdict.ts';
import type { BirthError, ClockNotice } from '../ui/birth.ts';
import type { LinkError } from '../share/link.ts';

/** Numbers a koota sentence may mention. */
export interface KootaFacts {
  /** Counted from the bride's to the groom's. */
  starCount: number;
  rashiCount: number;
  /** The bride's; the same as the groom's in the sentences that use them. */
  star: number;
  nadi: number;
}

const TARA = ['Parama Mitra', 'Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyak', 'Sadhana', 'Naidhana', 'Mitra'];
const NAKSHATRA = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Makha', 'Pubba', 'Uttara', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Moola', 'Purvashadha', 'Uttarashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purvabhadra', 'Uttarabhadra', 'Revati',
];
const NADI = ['Adi', 'Madhya', 'Antya'];

const ordinal = (n: number): string => {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${(!teen && ['', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;
};
const list = (items: string[]): string =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`;

const koota: Record<KootaId, { name: string; short: string; about: string }> = {
  varna: { name: 'Varna', short: 'Varna', about: 'Outlook and inner growth' },
  vashya: { name: 'Vashya', short: 'Vashya', about: 'Mutual attraction' },
  tara: { name: 'Tara', short: 'Tara', about: 'Health and well-being' },
  yoni: { name: 'Yoni', short: 'Yoni', about: 'Physical compatibility' },
  maitri: { name: 'Graha Maitri', short: 'Maitri', about: 'Meeting of minds' },
  gana: { name: 'Gana', short: 'Gana', about: 'Temperament' },
  bhakoot: { name: 'Rashi (Bhakoot)', short: 'Rashi', about: 'Family life and prosperity' },
  nadi: { name: 'Nadi', short: 'Nadi', about: 'Constitution and children' },
};

const taraCount = (f: KootaFacts) =>
  `From the bride’s star to the groom’s is ${f.starCount}, remainder ${f.starCount % 9}: ${TARA[f.starCount % 9]} tara.`;
const rashiCount = (f: KootaFacts) => `The groom’s rashi is the ${ordinal(f.rashiCount)} from the bride’s.`;

const outcome: Record<KootaOutcome, (f: KootaFacts) => string> = {
  'varna.good': () => 'The groom’s varna is equal to or above the bride’s. Favourable.',
  'varna.low': () => 'The groom’s varna is below the bride’s, so no point is given.',
  'vashya.mutual': () => 'Each rashi is amenable to the other. Favourable.',
  'vashya.groomAmenable': () => 'The groom’s rashi is amenable to the bride’s. Favourable.',
  'vashya.brideAmenable': () => 'The bride’s rashi is amenable to the groom’s. Favourable.',
  'vashya.none': () => 'Neither rashi is amenable to the other.',
  'vashya.sameRashi': () => 'Both have the same rashi. Raman’s list does not cover this, so no points are given.',
  'tara.good': (f) => `${taraCount(f)} Favourable.`,
  'tara.low': (f) => `${taraCount(f)} Not favourable.`,
  'yoni.same': () => 'Both have the same yoni. The best match.',
  'yoni.friendly': () => 'The two animals are friendly.',
  'yoni.neutral': () => 'The two animals are neutral to each other.',
  'yoni.unfriendly': () => 'The two animals do not get along well.',
  'yoni.hostile': () => 'The two animals are natural enemies. Raman says to avoid this.',
  'maitri.sameLord': () => 'Both rashis have the same lord. The best match.',
  'maitri.friends': () => 'The two lords are friends. The best match.',
  'maitri.passable': () => 'One lord is a friend, the other neutral. Acceptable.',
  'maitri.neutral': () => 'The two lords are neutral to each other.',
  'maitri.strained': () => 'One of the lords sees the other as an enemy.',
  'maitri.enemies': () => 'The two lords are enemies. Raman says to avoid this.',
  'gana.same': () => 'Both have the same gana. The best match.',
  'gana.compatible': () => 'Deva and Manushya ganas go well together.',
  'gana.rakshasaGroom': () => 'Only the groom has Rakshasa gana. The points are low, but Raman finds it acceptable.',
  'gana.rakshasaBride': () => 'Only the bride has Rakshasa gana. Raman does not recommend this.',
  'bhakoot.good': (f) => `${rashiCount(f)} Favourable.`,
  'bhakoot.seventh': () => 'The two rashis face each other, 7th from one another. Favourable.',
  'bhakoot.sameRashi': () => 'Both have the same rashi. Favourable.',
  'bhakoot.sameStar': (f) => `Both have ${NAKSHATRA[f.star]}, a star Raman advises against sharing.`,
  'bhakoot.samePada': () => 'Both have the same star and the same pada. Not favourable.',
  'bhakoot.low': (f) => `${rashiCount(f)} Not favourable.`,
  'nadi.good': () => 'The nadis are different. Favourable.',
  'nadi.same': (f) => `Both have ${NADI[f.nadi]} Nadi.`,
  'nadi.sameMadhya': () => 'Both have Madhya Nadi. Raman allows no exception for this one.',
};

const excuse: Record<ExcuseId, string> = {
  'nadi.rashiRajju': 'Rashi Koota and Rajju are both favourable.',
  'nadi.sameLord': 'Both rashis have the same lord.',
  'nadi.friendlyLords': 'The lords of the two rashis are friends.',
  'nadi.padaCount': 'Counted by pada instead of star, the nadis are different.',
  'nadi.sameRashiOtherStar': 'The rashi is the same but the stars are different.',
  'nadi.sameStarOtherPada': 'The star is the same but the padas are different.',
  'bhakoot.sameLord': 'Both rashis have the same lord.',
  'bhakoot.friendlyLords': 'The lords of the two rashis are friends.',
  'bhakoot.otherPada': 'The star is the same but the padas are different.',
  'gana.beyond14': 'The bride’s star is beyond the 14th from the groom’s.',
  'gana.rashiLords': 'The two rashis have the same lord, or lords who are friends.',
  'maitri.navamsaLords': 'The lords of the two Moon navamsas are friends.',
  'maitri.opposite': 'The two rashis are 7th from each other.',
  'rajju.fourGood': 'Graha Maitri, Rashi, Tara and Mahendra are all favourable.',
  'streeDeergha.rashiMaitri': 'Rashi Koota and Graha Maitri are both favourable.',
  'kuja.withGuru': 'Kuja is together with Guru.',
  'kuja.withChandra': 'Kuja is together with Chandra.',
  'kuja.guruInLagna': 'Guru is in the Lagna.',
  'kuja.shukraInLagna': 'Shukra is in the Lagna.',
  'kuja.both': 'Both partners have Kuja Dosha.',
};

const source: Record<RuleSource, string> = {
  raman: 'Raman',
  vedastro: 'Raman, from VedAstro’s summary',
  common: 'Rule used by many websites',
};

const concern: Record<ConcernId, string> = {
  score: 'Score below 18',
  nadi: 'Nadi Dosha',
  bhakoot: 'Bhakoot Dosha',
  gana: 'Gana Dosha',
  rajju: 'Rajju Dosha',
  vedha: 'Vedha',
  kujaBride: 'Kuja Dosha (bride)',
  kujaGroom: 'Kuja Dosha (groom)',
  dashaSandhi: 'Dasha Sandhi',
  yoni: 'Yoni',
  maitri: 'Graha Maitri',
};

const state: Record<DoshaState, string> = { active: 'Present', softened: 'Softened', cancelled: 'Cancelled' };
const policy: Record<PariharaPolicy, string> = { strict: 'Strict', graded: 'Graded', raman: 'Raman’s exceptions' };

const graha: Record<Graha, string> = {
  ravi: 'Ravi', chandra: 'Chandra', kuja: 'Kuja', budha: 'Budha', guru: 'Guru', shukra: 'Shukra', shani: 'Shani',
  rahu: 'Rahu', ketu: 'Ketu',
};
const grahaLong: Record<Graha, string> = {
  ravi: 'Ravi (Sun)', chandra: 'Chandra (Moon)', kuja: 'Kuja (Mars)', budha: 'Budha (Mercury)', guru: 'Guru (Jupiter)',
  shukra: 'Shukra (Venus)', shani: 'Shani (Saturn)', rahu: 'Rahu', ketu: 'Ketu',
};
const grahaShort: Record<Graha, string> = {
  ravi: 'Su', chandra: 'Mo', kuja: 'Ma', budha: 'Me', guru: 'Ju', shukra: 'Ve', shani: 'Sa', rahu: 'Ra', ketu: 'Ke',
};

const kujaFrom: Record<KujaReference, string> = { lagna: 'From Lagna', chandra: 'From Chandra', shukra: 'From Shukra' };
const kujaHouse: Record<KujaReference, (house: number) => string> = {
  lagna: (house) => `the ${ordinal(house)} house from Lagna`,
  chandra: (house) => `the ${ordinal(house)} house from Chandra`,
  shukra: (house) => `the ${ordinal(house)} house from Shukra`,
};
const kujaStatus: Record<KujaPoint['status'], (house: number, rashi: string) => string> = {
  clear: (house) => `None (${ordinal(house)} house)`,
  exempt: (house, rashi) => `Exempt (${ordinal(house)} house, in ${rashi})`,
  dosha: (house) => `Kuja Dosha (${ordinal(house)} house)`,
};

const junction: Record<NamedJunction, string> = {
  kujaRahu: 'Kuja–Rahu Sandhi', rahuBrihaspati: 'Rahu–Brihaspati Sandhi', shukraAditya: 'Shukra–Aditya Sandhi',
};

const band: Record<Band, { word: string; range: string }> = {
  low: { word: 'Low', range: 'below 18' },
  medium: { word: 'Medium', range: '18 or more' },
  good: { word: 'Good', range: '25 or more' },
};
/** In front of a list of checks, and beside a single one. */
const effect: Record<Result, string> = { fail: 'Fails the match', care: 'Caution', pass: 'No problem' };
const advice: Record<Result | 'excusable', string> = {
  fail: 'Ask an astrologer before deciding. Raman says that no horoscope should be rejected until it has been examined from every astrological angle.',
  excusable: 'Every dosha that fails this match has an exception (parihara). If your astrologer accepts it, the match passes.',
  care: 'No dosha fails this match. Still, talk over the cautions with an astrologer before deciding.',
  pass: 'The score is 18 or more, and no dosha stands against the match.',
};

const sharedStar: Record<SharedStar, (star: string) => string> = {
  approved: (star) => `Both have ${star}. Raman accepts this star when it is shared.`,
  ordinary: (star) => `Both have ${star}. Raman lists this star neither for nor against sharing.`,
  rejected: (star) => `Both have ${star}, a star Raman advises against sharing.`,
};

const streeDeergha: Record<ExtraKootas['streeDeergha']['level'], (count: number) => string> = {
  good: (n) => `The groom’s star is the ${ordinal(n)} from the bride’s, beyond the 9th. Favourable.`,
  partial: (n) => `The groom’s star is the ${ordinal(n)} from the bride’s. Some accept this; Raman asks for more than 9.`,
  low: (n) => `The groom’s star is only the ${ordinal(n)} from the bride’s. Raman asks for more than 9.`,
};

const birthError: Record<BirthError, string> = {
  'date.missing': 'Enter the day, month and year.',
  'date.unreal': 'There is no such date. Please check it.',
  'date.range': 'Enter a year from 1900 up to today.',
  'time.missing': 'Enter the hour and minute.',
  'time.unreal': 'There is no such time. Please check it.',
  'time.clock': 'Choose AM, PM or 24-hour.',
  'night.missing': 'Choose which night it was.',
  'place.missing': 'Choose a place from the list.',
  'place.coordinates.missing': 'Enter the latitude and longitude.',
  'place.latitude': 'Latitude must be between -66 and 66.',
  'place.longitude': 'Longitude must be between -180 and 180.',
};

const clockNotice: Record<ClockNotice, string> = {
  warTime: 'India’s clocks ran an hour ahead at that time (1941–45), so this is taken as UTC+6:30.',
  repeated: 'Clocks were put back that day, so this time happened twice. The first one is used.',
  skipped: 'Clocks were put forward that day and this time did not exist. Please check it.',
};

const sensitive: Record<SensitiveField, string> = {
  rashi: 'Rashi', nakshatra: 'Nakshatra', pada: 'Pada', lagna: 'Lagna', navamsaLagna: 'Navamsa Lagna',
};

const ayanamsa: Record<AyanamsaId, string> = { lahiri: 'Lahiri (Chitra Paksha)', raman: 'Raman', kp: 'KP (Krishnamurti)' };
const node: Record<NodeType, string> = { mean: 'Mean', true: 'True' };

const linkError: Record<LinkError, string> = {
  damaged: 'This link is incomplete or damaged. Ask for it again, or enter the details below.',
  newer: 'This link was made by a newer version. Reload the page and try again.',
};

export const en = {
  appName: 'Kundali Milan',
  tagline: 'Horoscope matching in the South Indian tradition',
  privacy: 'Everything is calculated on your device. Birth details are not sent anywhere.',
  /** From the maker of the site. It says nothing about the match, so it suits every result. */
  wish: { text: 'Best wishes to both families', from: 'Shrivatsa Kedilaya' },
  language: 'Language',
  bride: 'Bride',
  groom: 'Groom',
  list,
  ordinal,

  // Terms
  rashi: ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'],
  nakshatra: NAKSHATRA,
  graha, grahaLong, grahaShort,
  lagna: 'Lagna',
  lagnaShort: 'La',
  varna: ['Brahmin', 'Kshatriya', 'Vaishya', 'Shudra'],
  yoni: ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'],
  gana: ['Deva', 'Manushya', 'Rakshasa'],
  nadi: NADI,
  rajju: ['Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro'],
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  clockText: (hour: number, minute: number) =>
    `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`,
  duration: (years: number, months: number, days: number) =>
    `${plural(years, 'year')} ${plural(months, 'month')} ${plural(days, 'day')}`,
  days: (n: number) => plural(n, 'day'),

  form: {
    name: 'Name',
    optional: 'optional',
    date: 'Date of birth',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    time: 'Time of birth',
    hour: 'Hour',
    minute: 'Minute',
    am: 'AM',
    pm: 'PM',
    h24: '24-hour',
    place: 'Place of birth',
    nightQuestion: 'The date changes at midnight. Which night was it?',
    nightBetween: (first: string, second: string) => `Between ${first} and ${second}`,
    nightMoved: (date: string) => `The birth date is taken as ${date}.`,
    submit: 'Show the match',
    fix: 'Please correct the fields marked above.',
    reading: (star: string, pada: number, rashi: string, lagna: string) =>
      `${star}, pada ${pada} · ${rashi} rashi · ${lagna} lagna`,
  },
  birthError,
  clockNotice,

  place: {
    where: 'Where',
    india: 'In India',
    abroad: 'Outside India',
    coordinates: 'Enter coordinates',
    hint: 'Type in Kannada or English',
    villages: 'Include villages of',
    villagesHeading: 'Villages',
    state: 'State',
    loading: 'Loading the list of places…',
    failed: 'The list could not be loaded. Check the connection.',
    retry: 'Try again',
    none: 'No such place found. Try another spelling.',
    tryVillages: 'If it is a village, tick the box below.',
    more: 'There are more. Add the taluk or district after a comma, for example: Hosahalli, Tiptur',
    results: (n: number) => plural(n, 'place'),
    near: (km: number, town: string) => `${km} km from ${town}`,
    latitude: 'Latitude',
    longitude: 'Longitude',
    signs: 'In decimal degrees. South and west are negative.',
    zone: 'Time zone',
    north: 'N', south: 'S', east: 'E', west: 'W',
    entered: 'Coordinates entered by hand',
  },

  settings: {
    title: 'Calculation settings',
    ayanamsa: 'Ayanamsa',
    node: 'Rahu and Ketu',
    note: 'Lahiri and mean Rahu are what most Indian software uses. Rahu and Ketu do not affect the score.',
  },
  ayanamsa,
  node,

  report: {
    title: 'Match report',
    made: (date: string) => `Made on ${date}`,
    edit: 'Change details',
    print: 'Print / PDF',
    share: 'Share',
    sections: 'Sections',
    score: (total: string) => `${total} of 36 points`,
    toDiscuss: 'To discuss with an astrologer',
    exceptions: (n: number) => `${plural(n, 'exception')} noted`,
    lowScore: (total: string) => `The total is ${total} of 36. At least 18 is usually asked for.`,
    websites: (total: string, kootas: string[]) =>
      `Most websites would show ${total} of 36, because they score ${list(kootas)} differently. This report follows B. V. Raman.`,
    websitesSame: 'Most websites would show the same total. This report follows B. V. Raman.',
  },
  verdict: {
    title: 'Overall result',
    /** One of these two is always the big word. */
    pass: 'Pass',
    fail: 'Fail',
    withCare: 'with cautions',
    effect,
    advice,
    unsure: 'This could change if the birth time is 5 minutes off.',
    how: 'How the result is decided',
    rule: 'The match fails if the score is below 18, or if there is Nadi, Bhakoot, Gana or Rajju Dosha, or Vedha. '
      + 'Kuja Dosha, Dasha Sandhi, hostile yonis and enemy rashi lords are cautions and do not fail a match on their own. '
      + 'Raman says that Kuja Dosha gets more attention than it deserves, and he gives no rule for Dasha Sandhi. '
      + 'Hostile yonis and enemy lords he does say to avoid, so ask your astrologer about them in particular.',
  },
  band,
  concern,
  state,

  charts: {
    title: 'Charts',
    d1: 'Rashi chart (D1)',
    d9: 'Navamsa chart (D9)',
    rashiShort: 'Rashi',
    navamsaShort: 'Navamsa',
    star: (star: string, pada: number) => `${star}, pada ${pada}`,
    empty: 'empty',
  },

  kootas: {
    title: 'The eight kootas',
    koota: 'Koota',
    points: 'Points',
    meaning: 'Meaning',
    total: 'Total',
    varnaNote: 'Varna here is a grade read from the rashi. It has nothing to do with caste.',
    ganaNote: 'Gana describes temperament, not character.',
  },
  koota,
  outcome,

  doshas: {
    title: 'Doshas and other checks',
    exceptions: 'Exceptions (parihara)',
    strictNote: 'Exceptions are noted for your astrologer. They do not change the points or remove the dosha.',
    gradedNote: 'Any exception softens the dosha to a caution. Points do not change.',
    ramanNote: 'Raman’s own exceptions cancel the dosha. Points do not change.',
    none: 'None',
    present: 'Present',
    favourable: 'Favourable',
    notFavourable: 'Not favourable',
    partly: 'Partly',
    absent: 'Absent',
    rajju: 'Rajju',
    rajjuSame: (group: string) => `Both stars are in ${group} Rajju.`,
    rajjuDifferent: (bride: string, groom: string) => `The stars are in different groups: bride ${bride}, groom ${groom}.`,
    vedha: 'Vedha',
    vedhaYes: 'The two stars obstruct each other.',
    vedhaNo: 'The two stars do not obstruct each other.',
    mahendra: 'Mahendra',
    mahendraYes: (n: number) => `The groom’s star is the ${ordinal(n)} from the bride’s. A good sign for well-being and children.`,
    mahendraNo: (n: number) => `The groom’s star is the ${ordinal(n)} from the bride’s. Mahendra is a bonus when present; its absence is not a dosha.`,
    streeDeergha: 'Stree Deergha',
    sharedStar: 'Same star',
    starOrder: 'Order of the stars',
    brideStarFirst: 'Both have the same rashi and the bride’s star comes first. Narada accepts this; Garga does not.',
  },
  excuse,
  source,
  policy,
  policyTitle: 'Review only: how exceptions count',
  streeDeergha,
  sharedStar,

  kuja: {
    title: 'Kuja Dosha',
    rule: 'Kuja in the 2nd, 4th, 7th, 8th or 12th house, counted from Lagna, Chandra or Shukra. Raman calls it weakest from Lagna and strongest from Shukra.',
    position: (rashi: string) => `Kuja in ${rashi}`,
    both: 'Kuja Dosha (both)',
    found: (houses: string[]) => `Kuja is in ${list(houses)}.`,
    common: 'By these rules about 6 in 10 people have it from at least one of the three points.',
    quote: '“…does not deserve that consideration which is now being paid to it.”',
    quoteSource: 'B. V. Raman on Kuja Dosha, Muhurtha (1948), page 100',
  },
  kujaFrom,
  kujaHouse,
  kujaStatus,

  dasha: {
    title: 'Vimshottari Dasha',
    balance: 'Balance at birth',
    balanceOf: (lord: string) => `${lord} Dasha`,
    now: 'Now',
    nowUntil: (lord: string, date: string) => `${lord} Dasha until ${date}`,
    timeline: 'Mahadashas over the next 50 years',
    sandhi: 'Dasha Sandhi',
    sandhiRule: 'Both partners changing mahadasha at nearly the same time. Within 6 months is flagged; within 12 months is only noted. Raman gives no rule for this.',
    sandhiWhen: (months: string[]) => `Both change mahadasha within 6 months of each other: ${list(months)}.`,
    sandhiNone: 'No change of both within 12 months of each other in the next 50 years.',
    change: (from: string, to: string) => `${from} to ${to}`,
    gap: 'gap',
    close: 'Within 6 months',
    near: 'Within 12 months',
    from: 'From',
    to: 'To',
    dates: 'Mahadasha dates',
    lord: 'Dasha',
    shift: 'If the birth time is 5 minutes off, these dates move by up to a month.',
  },
  junction,

  accuracy: {
    title: 'If the birth time is 5 minutes off',
    changes: (fields: string[]) => `${list(fields)} could change.`,
    steady: 'Nothing important changes.',
    range: (min: string, max: string) => `The total could be anywhere from ${min} to ${max}.`,
    rangeSame: (total: string) => `The total stays ${total}.`,
    result: (results: string[]) => `The overall result could also be: ${results.join(' / ')}.`,
    resultSame: 'The overall result stays the same.',
    navamsa: 'The Navamsa Lagna changes about every 13 minutes, so the D9 chart needs an exact birth time.',
  },
  sensitive,

  positions: {
    title: 'Positions of the grahas',
    graha: 'Graha',
    rashi: 'Rashi, degree',
    star: 'Nakshatra, pada',
    navamsa: 'Navamsa',
    retrograde: 'retrograde',
    ayanamsa: (name: string, degrees: string) => `Ayanamsa: ${name}, ${degrees}`,
  },

  limits: {
    title: 'What this report does not judge',
    text: 'Raman puts the length of life and the strength of the 7th and 8th houses before the koota score. This report does not look at them. Please ask an astrologer who can read both charts.',
    decision: 'This is a traditional calculation, offered as guidance. It should not be the only basis for a decision about marriage.',
  },

  share: {
    title: 'Share this report',
    warning: 'Anyone who has the link can read both birth dates, times and places.',
    names: 'Include the names in the link',
    link: 'Link',
    copy: 'Copy link',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the link and copy it yourself.',
    send: 'Send…',
    close: 'Close',
  },
  linkError,

  footer: {
    offline: 'Works without internet after the first visit.',
    places: 'Place data',
    kannadaNames: 'Kannada place names',
    font: 'Font',
    astronomy: 'Astronomy',
    licences: 'Licences',
  },
};

export type Words = typeof en;
