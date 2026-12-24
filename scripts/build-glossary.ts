/** Writes docs/KANNADA_GLOSSARY.md: every text of the app in both languages, side by side, for review. */
import { writeFileSync } from 'node:fs';
import { en } from '../src/i18n/en.ts';
import { kn } from '../src/i18n/kn.ts';
import { allTexts } from './text-samples.ts';

const SECTIONS: [string, RegExp][] = [
  ['Names and terms', /^(appName|tagline|privacy|language|bride|groom|list|ordinal|rashi|nakshatra|graha|lagna|varna|yoni|gana|nadi|rajju)/],
  ['Dates and times', /^(months|weekdays|clockText|duration|days)/],
  ['Form', /^(form|birthError|clockNotice|place|settings|ayanamsa|node|linkError)/],
  ['Summary', /^(report|verdict|band|concern|state)/],
  ['Charts and positions', /^(charts|positions|accuracy|sensitive)/],
  ['Kootas', /^(kootas|koota|outcome)/],
  ['Doshas', /^(doshas|excuse|source|policy|streeDeergha|sharedStar)/],
  ['Kuja Dosha', /^kuja/],
  ['Dasha', /^(dasha|junction)/],
  ['Everything else', /./],
];

const kannada = new Map(allTexts(kn).map((e) => [e.path, e.text]));
let left = allTexts(en);
const lines = [
  '# Kannada wording', '',
  'Every text of the app in both languages. Values such as dates and numbers are examples.',
  'To change a text, edit `src/i18n/kn.ts` and run `npm run docs:glossary`.', '',
];
for (const [title, pattern] of SECTIONS) {
  const here = left.filter((e) => pattern.test(e.path));
  left = left.filter((e) => !pattern.test(e.path));
  lines.push(`## ${title}`, '', '| English | ಕನ್ನಡ | Where |', '| --- | --- | --- |');
  for (const { path, text } of here) lines.push(`| ${text} | ${kannada.get(path)} | \`${path}\` |`);
  lines.push('');
}
writeFileSync('docs/KANNADA_GLOSSARY.md', lines.join('\n'));
console.log(`${kannada.size} texts`);
