/**
 * Every exception restated from the sources, without using the app's tables or helpers,
 * and compared with the app over all 11,664 pairs of padas.
 */
import { describe, expect, it } from 'vitest';
import { computeChart } from '../../src/engine/chart.ts';
import { placeLongitude } from '../../src/engine/zodiac.ts';
import { extraKootas } from '../../src/rules/extraKootas.ts';
import { scoreKootas } from '../../src/rules/kootas.ts';
import { kujaDosha } from '../../src/rules/kujaDosha.ts';
import { matchCharts } from '../../src/rules/match.ts';
import { PARIHARA_POLICIES, coupleExcuses, kujaExcuses } from '../../src/rules/parihara.ts';

const LORDS = 'Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter'.split(' ');
/** The only pairs that are friends both ways in Raman's table. */
const MUTUAL = ['Moon Sun', 'Mars Sun', 'Jupiter Sun', 'Jupiter Mars', 'Mercury Venus', 'Saturn Venus'];
const friends = (a: string, b: string) => MUTUAL.includes([a, b].sort().join(' '));
/** Friend one way, neutral the other: "passable", so no exception is needed. */
const PASSABLE = ['Mercury Sun', 'Mars Moon', 'Jupiter Moon', 'Mercury Saturn'];
const passable = (a: string, b: string) => PASSABLE.includes([a, b].sort().join(' '));
const HUMOUR = 'VPSSPV'; // Vata, Pitta, Shleshma, forwards then backwards
const ROPE = 'PKNTSTNKP'; // Pada, Kati, Nabhi, kanTha, Shiro and back
const RAKSHASA = [2, 8, 9, 13, 15, 17, 18, 22, 23];

interface Person { p: number; star: number; rashi: number; lord: string; navamsaLord: string }
const person = (p: number): Person => ({
  p, star: Math.floor(p / 4), rashi: Math.floor(p / 9), lord: LORDS[Math.floor(p / 9)],
  // Navamsas run on through the zodiac from Mesha, one per pada.
  navamsaLord: LORDS[p % 12],
});

function expected(b: Person, g: Person) {
  const step = (from: number, to: number, size: number) => ((to - from + size) % size) + 1;
  const [rashiCount, starCount] = [step(b.rashi, g.rashi, 12), step(b.star, g.star, 27)];
  const oneLord = b.lord === g.lord;
  const lordsAgree = oneLord || friends(b.lord, g.lord);
  const advisedAgainst = [1, 8, 14, 17, 18, 22, 23, 24].includes(b.star);
  const rashiKuta = rashiCount === 1 ? b.p !== g.p && !(b.star === g.star && advisedAgainst) : rashiCount >= 7;
  const sameRope = ROPE[b.star % 9] === ROPE[g.star % 9];
  const [hb, hg] = [HUMOUR[b.star % 6], HUMOUR[g.star % 6]];
  const list = (o: Record<string, boolean>) => Object.keys(o).filter((k) => o[k]).sort();
  return {
    nadi: hb === hg && hb !== 'P' ? list({
      'nadi.rashiRajju': rashiKuta && !sameRope,
      'nadi.sameLord': oneLord,
      'nadi.friendlyLords': !oneLord && lordsAgree,
      'nadi.padaCount': HUMOUR[b.p % 6] !== HUMOUR[g.p % 6],
      'nadi.sameRashiOtherStar': b.rashi === g.rashi && b.star !== g.star,
      'nadi.sameStarOtherPada': b.star === g.star && b.p !== g.p,
    }) : [],
    bhakoot: rashiKuta ? [] : list({
      'bhakoot.sameLord': rashiCount > 1 && oneLord,
      'bhakoot.friendlyLords': rashiCount > 1 && !oneLord && lordsAgree,
      'bhakoot.otherPada': rashiCount === 1 && b.p !== g.p,
    }),
    gana: RAKSHASA.includes(b.star) && !RAKSHASA.includes(g.star) ? list({
      'gana.beyond14': step(g.star, b.star, 27) > 14,
      'gana.rashiLords': [2, 5, 6, 8, 9, 12].includes(rashiCount) && lordsAgree,
    }) : [],
    maitri: lordsAgree || passable(b.lord, g.lord) ? [] : list({
      'maitri.navamsaLords': b.navamsaLord === g.navamsaLord || friends(b.navamsaLord, g.navamsaLord),
      'maitri.opposite': rashiCount === 7,
    }),
    rajju: sameRope ? list({
      'rajju.fourGood': lordsAgree && rashiKuta && [0, 2, 4, 6, 8].includes(starCount % 9) && (starCount - 1) % 3 === 0 && starCount > 1 && starCount < 28,
    }) : [],
    streeDeergha: starCount > 9 ? [] : list({ 'streeDeergha.rashiMaitri': rashiKuta && lordsAgree }),
  };
}

/** Vedha as Raman writes it on p. 90. */
const VEDHA = ('Ashwini–Jyeshtha Bharani–Anuradha Krittika–Vishakha Rohini–Swati Ardra–Shravana Punarvasu–Uttarashadha '
  + 'Pushya–Purvashadha Ashlesha–Moola Makha–Revati Pubba–Uttarabhadra Uttara–Poorvabhadra Hasta–Shatabhisha '
  + 'Mrigashira–Dhanishta').split(' ');
const STARS = ('Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Makha Pubba Uttara Hasta '
  + 'Chitra Swati Vishakha Anuradha Jyeshtha Moola Purvashadha Uttarashadha Shravana Dhanishta Shatabhisha '
  + 'Poorvabhadra Uttarabhadra Revati').split(' ');

const BASE = computeChart(Date.parse('1970-01-15T02:30:00Z'), 9.93988, 76.2602);
const withMoon = (moon: number) => ({
  ...BASE, grahas: { ...BASE.grahas, chandra: { ...BASE.grahas.chandra, ...placeLongitude(moon) } },
});

/** Exceptions that only websites use, so they count for nothing when only Raman's own do. */
const WEBSITES_ONLY = ['nadi.sameRashiOtherStar', 'nadi.sameStarOtherPada'];

/** The animal of each star (p. 83) and the hostile pairs (p. 84). He prints "monkey and cat"; the tables have the sheep. */
const ANIMALS = ('Horse Elephant Sheep Serpent Serpent Dog Cat Sheep Cat Rat Rat Cow Buffalo Tiger Buffalo Tiger Deer Deer '
  + 'Dog Monkey Mongoose Monkey Lion Horse Lion Cow Elephant').split(' ');
const HOSTILE = 'Cow–Tiger Elephant–Lion Buffalo–Horse Deer–Dog Mongoose–Serpent Monkey–Sheep Cat–Rat'.split(' ');
/** The only lords that are enemies both ways in his table (p. 86). */
const ENEMIES = ['Saturn Sun', 'Sun Venus'];
/** These two ask for care but never fail a match. */
const CAUTIONS = ['yoni', 'maitri'];

describe('flags and the overall result', () => {
  it('are right for every pair, whatever exceptions are allowed to do', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 108; i++) {
      for (let j = 0; j < 108; j++) {
        const [b, g] = [person(i), person(j)];
        const count = ((g.rashi - b.rashi + 12) % 12) + 1;
        const advisedAgainst = [1, 8, 14, 17, 18, 22, 23, 24].includes(b.star);
        const pair = [`${STARS[b.star]}–${STARS[g.star]}`, `${STARS[g.star]}–${STARS[b.star]}`];
        const [bride, groom] = [withMoon((i + 0.5) * (10 / 3)), withMoon((j + 0.5) * (10 / 3))];
        const { total } = matchCharts(bride, groom, { nowMs: 0 });
        const want = [
          total < 18 && 'score',
          HUMOUR[b.star % 6] === HUMOUR[g.star % 6] && 'nadi',
          (count === 1 ? i === j || (b.star === g.star && advisedAgainst) : count < 7) && 'bhakoot',
          RAKSHASA.includes(b.star) && !RAKSHASA.includes(g.star) && 'gana',
          ROPE[b.star % 9] === ROPE[g.star % 9] && 'rajju',
          pair.some((p) => VEDHA.includes(p)) && 'vedha',
          HOSTILE.includes([ANIMALS[b.star], ANIMALS[g.star]].sort().join('–')) && 'yoni',
          ENEMIES.includes([b.lord, g.lord].sort().join(' ')) && 'maitri',
        ].filter((id) => id !== false);
        const exceptions: Record<string, string[]> = expected(b, g);
        const excused = (id: string) => (exceptions[id] ?? []).length > 0;
        const excusedByRaman = (id: string) => (exceptions[id] ?? []).some((e) => !WEBSITES_ONLY.includes(e));
        for (const policy of PARIHARA_POLICIES) {
          const { verdict } = matchCharts(bride, groom, { policy, nowMs: 0 });
          const got = verdict.concerns.map((c) => c.id).filter((id) => !id.startsWith('kuja') && id !== 'dashaSandhi');
          if (got.join() !== want.join()) throw new Error(`padas ${i}, ${j}: ${got} instead of ${want}`);
          const standing = want.filter((id) => policy !== 'raman' || !excusedByRaman(id));
          const failing = standing.filter((id) => !CAUTIONS.includes(id) && (policy !== 'graded' || !excused(id)));
          // Neither chart has Kuja Dosha, so whatever else was found is Dasha Sandhi.
          const caution = standing.length > 0 || verdict.concerns.length > want.length;
          const overall = failing.length ? 'fail' : caution ? 'care' : 'pass';
          const excusable = failing.length > 0 && failing.every(excused);
          if (verdict.result !== overall || verdict.excusable !== excusable) {
            throw new Error(`padas ${i}, ${j}, ${policy}: ${verdict.result}, ${verdict.excusable} instead of ${overall}, ${excusable}`);
          }
          seen.add(`${policy} ${overall}${excusable ? ' excusable' : ''}`);
        }
      }
    }
    // Every kind of result must occur, or the comparison proves nothing about it. An exception that only websites
    // use never stands alone: it is then one star for both, which is Rajju Dosha as well.
    expect([...seen].sort()).toEqual([
      'graded care', 'graded fail', 'graded pass', 'raman care', 'raman fail', 'raman pass',
      'strict care', 'strict fail', 'strict fail excusable', 'strict pass',
    ]);
  });
});

describe('exceptions', () => {
  it('match an independent restatement for every pair', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 108; i++) {
      for (let j = 0; j < 108; j++) {
        const [b, g] = [placeLongitude((i + 0.5) * (10 / 3)), placeLongitude((j + 0.5) * (10 / 3))];
        const got = coupleExcuses(b, g, scoreKootas(b, g), extraKootas(b, g));
        const want = expected(person(i), person(j));
        for (const key of Object.keys(want) as (keyof typeof want)[]) {
          const mine = [...got[key]].sort();
          if (mine.join() !== want[key].join()) throw new Error(`${key} for padas ${i}, ${j}: ${mine} instead of ${want[key]}`);
          mine.forEach((e) => seen.add(e));
        }
      }
    }
    // Each rule must actually occur somewhere, or the comparison proves nothing about it.
    expect([...seen].sort()).toEqual([
      'bhakoot.friendlyLords', 'bhakoot.otherPada', 'bhakoot.sameLord', 'gana.beyond14', 'gana.rashiLords',
      'maitri.navamsaLords', 'maitri.opposite', 'nadi.friendlyLords', 'nadi.padaCount', 'nadi.rashiRajju',
      'nadi.sameLord', 'nadi.sameRashiOtherStar', 'nadi.sameStarOtherPada', 'rajju.fourGood', 'streeDeergha.rashiMaitri',
    ]);
  });

  it('list Kuja Dosha in both charts for each partner that has it', () => {
    const at = (iso: string) => computeChart(Date.parse(iso), 9.93988, 76.2602);
    const [without, having] = [kujaDosha(at('1970-01-15T02:30:00Z')), kujaDosha(at('1968-03-13T02:30:00Z'))];
    expect(kujaExcuses(having, having)).toEqual(['kuja.both']);
    expect(kujaExcuses(having, without)).toEqual([]);
    expect(kujaExcuses(without, having)).toEqual([]);
  });

  it('warn about Garga\'s objection only when the bride\'s star comes first in a shared rashi', () => {
    const first = (bride: number, groom: number) => matchCharts(withMoon(bride), withMoon(groom), { nowMs: 0 }).brideStarFirst;
    expect(first(5, 20)).toBe(true); // Ashwini, then Bharani, both Mesha
    expect(first(20, 5)).toBe(false);
    expect(first(5, 6)).toBe(false); // same star
    expect(first(5, 45)).toBe(false); // different rashi
  });
});
