/** Example values for every text that needs some, so all texts can be listed and tested. */
import type { Words } from '../src/i18n/en.ts';

type Leaf = string | string[] | ((...args: never[]) => string);
export interface Entry {
  path: string;
  text: string;
}

const facts = { starCount: 10, rashiCount: 5, star: 0, nadi: 1 };
const BY_PATH: [RegExp, (w: Words) => unknown[]][] = [
  [/^list$/, (w) => [[w.bride, w.groom]]],
  [/^ordinal$/, () => [7]],
  [/^clockText$/, () => [6, 45]],
  [/^duration$/, () => [6, 6, 23]],
  [/^days$/, () => [173]],
  [/^form\.nightBetween$/, (w) => [`13 ${w.months[7]} (${w.weekdays[2]})`, `14 ${w.months[7]} (${w.weekdays[3]})`]],
  [/^form\.nightMoved$/, (w) => [`15 ${w.months[7]} 1996`]],
  [/^form\.reading$/, (w) => [w.nakshatra[8], 3, w.rashi[3], w.rashi[4]]],
  [/^outcome\./, () => [facts]],
  [/^place\.results$/, () => [8]],
  [/^place\.near$/, (w) => [6, w.appName === 'Kundali Milan' ? 'Tiptur' : 'ತಿಪಟೂರು']],
  [/^report\.made$/, (w) => [`23 ${w.months[11]} 2026`]],
  [/^report\.score$/, () => ['19']],
  [/^report\.exceptions$/, () => [2]],
  [/^report\.lowScore$/, () => ['15']],
  [/^report\.websites$/, (w) => ['20', [w.koota.vashya.short, w.koota.tara.short]]],
  [/^charts\.star$/, (w) => [w.nakshatra[0], 3]],
  [/^doshas\.rajjuSame$/, (w) => [w.rajju[0]]],
  [/^doshas\.rajjuDifferent$/, (w) => [w.rajju[0], w.rajju[4]]],
  [/^doshas\.mahendra/, () => [10]],
  [/^streeDeergha\./, () => [8]],
  [/^sharedStar\./, (w) => [w.nakshatra[3]]],
  [/^kuja\.position$/, (w) => [w.rashi[11]]],
  [/^kuja\.found$/, (w) => [[w.kujaHouse.chandra(7), w.kujaHouse.shukra(2)]]],
  [/^kujaHouse\./, () => [2]],
  [/^kujaStatus\./, (w) => [2, w.rashi[11]]],
  [/^dasha\.balanceOf$/, (w) => [w.graha.shani]],
  [/^dasha\.nowUntil$/, (w) => [w.graha.shani, `8 ${w.months[2]} 2030`]],
  [/^dasha\.sandhiWhen$/, (w) => [[`${w.months[2]} 2030`, `${w.months[8]} 2046`]]],
  [/^dasha\.change$/, (w) => [w.graha.kuja, w.graha.rahu]],
  [/^accuracy\.changes$/, (w) => [[w.sensitive.lagna, w.sensitive.navamsaLagna]]],
  [/^accuracy\.range$/, () => ['19', '26']],
  [/^accuracy\.rangeSame$/, () => ['19']],
  [/^accuracy\.result$/, (w) => [[w.verdict.fail]]],
  [/^positions\.ayanamsa$/, (w) => [w.ayanamsa.lahiri, '23°48′']],
];

/** Every text of one language, in the order of the dictionary. Throws when an example is missing. */
export function allTexts(w: Words): Entry[] {
  const entries: Entry[] = [];
  const walk = (value: Leaf | object, path: string) => {
    if (typeof value === 'string') entries.push({ path, text: value });
    else if (typeof value === 'function') {
      const example = BY_PATH.find(([pattern]) => pattern.test(path));
      if (!example) throw new Error(`No example for ${path}`);
      entries.push({ path, text: (value as (...args: unknown[]) => string)(...example[1](w)) });
    } else for (const [key, inner] of Object.entries(value)) walk(inner, path ? `${path}.${key}` : key);
  };
  walk(w, '');
  return entries;
}
