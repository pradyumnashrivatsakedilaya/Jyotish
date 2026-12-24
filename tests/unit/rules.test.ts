import { describe, expect, it } from 'vitest';
import { type Chart, computeChart } from '../../src/engine/chart.ts';
import type { VisibleGraha } from '../../src/engine/ephemeris.ts';
import { sensitivity } from '../../src/engine/sensitivity.ts';
import { DASHA_YEAR_MS, DAY_MS, type DashaPeriod } from '../../src/engine/dasha.ts';
import { type Placement, placeLongitude } from '../../src/engine/zodiac.ts';
import { dashaChanges, dashaSandhi, namedJunction } from '../../src/rules/dashaSandhi.ts';
import { extraKootas } from '../../src/rules/extraKootas.ts';
import { KOOTAS, KOOTA_MAX, type KootaId, maitriPoints, scoreKootas } from '../../src/rules/kootas.ts';
import { kujaDosha, kujaStatus } from '../../src/rules/kujaDosha.ts';
import { type MatchOptions, matchCharts, possibleResults, totalPoints, totalRange } from '../../src/rules/match.ts';
import {
  type DoshaState, EXCUSE_SOURCE, type ExcuseId, PARIHARA_POLICIES, type PariharaPolicy, applyPolicy, coupleExcuses,
} from '../../src/rules/parihara.ts';
import { commonVashyaGroup } from '../../src/rules/tables/common.ts';
import {
  RAMAN_VARNA, RAMAN_VASHYA, SHARED_STAR_APPROVED, SHARED_STAR_REJECTED,
} from '../../src/rules/tables/raman.ts';
import {
  GANA, VEDHA_PAIRS, YONI, nadiOfPada, nadiOfStar, rajjuOf, yoniPoints,
} from '../../src/rules/tables/shared.ts';
import { type Concern, type ConcernId, type Verdict, bandOf, judge } from '../../src/rules/verdict.ts';

const PLACE = [9.93988, 76.2602] as const;
const bride = computeChart(Date.parse('1970-01-15T02:30:00Z'), ...PLACE);
const groom = computeChart(Date.parse('1968-03-13T02:30:00Z'), ...PLACE);
const NOW = Date.parse('2026-12-23T00:00:00Z');

/** Moon in the middle of pada 0..107. */
const PADAS: Placement[] = Array.from({ length: 108 }, (_, p) => placeLongitude((p + 0.5) * (10 / 3)));
const pairs = PADAS.flatMap((b) => PADAS.map((g) => [b, g] as const));
const star = (nakshatra: number, pada = 1) => PADAS[nakshatra * 4 + pada - 1];
const points = (b: Placement, g: Placement) =>
  Object.fromEntries(scoreKootas(b, g).map((k) => [k.id, k.points])) as Record<KootaId, number>;
const sum = (b: Placement, g: Placement, key: 'points' | 'common') =>
  scoreKootas(b, g).reduce((t, k) => t + k[key], 0);
const excusesFor = (b: Placement, g: Placement) => coupleExcuses(b, g, scoreKootas(b, g), extraKootas(b, g));
const checksOf = (v: Verdict) => Object.fromEntries(v.checks.map((c) => [c.id, c.result]));

describe('worked couple: Prokerala\'s sample report', () => {
  const result = matchCharts(bride, groom, { nowMs: NOW });

  it('has the stars Prokerala prints', () => {
    expect(bride.grahas.chandra).toMatchObject({ rashi: 0, nakshatra: 0, pada: 3 });
    expect(groom.grahas.chandra).toMatchObject({ rashi: 4, nakshatra: 9, pada: 3 });
  });
  it('reproduces all eight published scores with the common method', () => {
    expect(result.kootas.map((k) => k.common)).toEqual([1, 0, 3, 2, 5, 1, 0, 8]);
    expect(result.commonTotal).toBe(20);
  });
  it('gives 19 with Raman\'s method', () => {
    expect(result.kootas.map((k) => k.points)).toEqual([1, 2, 0, 2, 5, 1, 0, 8]);
    expect(result.total).toBe(19);
    expect(result.verdict.band).toBe('medium');
  });
  it('flags Rajju, accepts Mahendra, finds no Vedha', () => {
    expect(result.extra.rajju).toEqual({ bride: 0, groom: 0, same: true });
    expect(result.extra.mahendra).toEqual({ count: 10, good: true });
    expect(result.extra.vedha.afflicted).toBe(false);
    expect(result.extra.streeDeergha).toEqual({ count: 10, level: 'good' });
  });
  it('finds Kuja Dosha only for the groom, only from Shukra', () => {
    expect(result.kuja.bride.points.map((p) => [p.house, p.status])).toEqual([[2, 'exempt'], [11, 'clear'], [3, 'clear']]);
    expect(result.kuja.groom.points.map((p) => [p.house, p.status])).toEqual([[1, 'clear'], [8, 'exempt'], [2, 'dosha']]);
    expect(result.kuja.bride.present).toBe(false);
    expect(result.kuja.groom.present).toBe(true);
  });
  it('fails on Bhakoot and Rajju, with a caution for the groom\'s Kuja Dosha', () => {
    expect(result.verdict.concerns.map((c) => c.id)).toEqual(['bhakoot', 'rajju', 'kujaGroom']);
    expect(checksOf(result.verdict)).toEqual({
      score: 'pass', nadi: 'pass', bhakoot: 'fail', gana: 'pass', rajju: 'fail', vedha: 'pass', kuja: 'care', dashaSandhi: 'pass',
      yoni: 'pass', maitri: 'pass',
    });
    expect(result.verdict.result).toBe('fail');
  });
});

describe('tables', () => {
  const sizes = (of: (n: number) => number) => {
    const count: Record<number, number> = {};
    for (let n = 0; n < 27; n++) count[of(n)] = (count[of(n)] ?? 0) + 1;
    return Object.values(count);
  };
  it('puts every star in exactly one group of each kind', () => {
    expect(sizes((n) => GANA[n])).toEqual([9, 9, 9]);
    expect(sizes(nadiOfStar)).toEqual([9, 9, 9]);
    expect(sizes(rajjuOf)).toEqual([6, 6, 6, 6, 3]);
    expect(sizes((n) => YONI[n])).toHaveLength(14);
  });
  it('pairs 26 stars for Vedha and leaves Chitra out', () => {
    const used = VEDHA_PAIRS.flat() as number[];
    expect(new Set(used).size).toBe(26);
    expect(used).not.toContain(13);
  });
  it('has a symmetric yoni table with 4 for the same animal', () => {
    for (let a = 0; a < 14; a++) {
      expect(yoniPoints(a, a)).toBe(4);
      for (let b = 0; b < 14; b++) {
        expect(yoniPoints(a, b)).toBe(yoniPoints(b, a));
        expect(yoniPoints(a, b)).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('scores zero for the seven sworn-enemy animal pairs', () => {
    // Horse–Buffalo, Elephant–Lion, Sheep–Monkey, Serpent–Mongoose, Dog–Deer, Cat–Rat, Cow–Tiger
    const hostile = [[0, 8], [1, 13], [2, 11], [3, 12], [4, 10], [5, 6], [7, 9]];
    const zero: number[][] = [];
    for (let a = 0; a < 14; a++) for (let b = a + 1; b < 14; b++) if (yoniPoints(a, b) === 0) zero.push([a, b]);
    expect(zero.sort()).toEqual(hostile.sort());
  });
  it('turns Raman\'s friendship table into the published 7×7 points grid', () => {
    const order: VisibleGraha[] = ['ravi', 'chandra', 'kuja', 'budha', 'guru', 'shukra', 'shani'];
    expect(order.map((a) => order.map((b) => maitriPoints(a, b)))).toEqual([
      [5, 5, 5, 4, 5, 0, 0], [5, 5, 4, 1, 4, 0.5, 0.5], [5, 4, 5, 0.5, 5, 3, 0.5], [4, 1, 0.5, 5, 0.5, 5, 4],
      [5, 4, 5, 0.5, 5, 0.5, 3], [0, 0.5, 3, 5, 0.5, 5, 5], [0, 0.5, 0.5, 4, 3, 5, 5],
    ]);
  });
  it('matches the pada-by-pada Nadi table Raman prints on p. 92', () => {
    // Ashwini 1 to Rohini 3, read off the three columns.
    expect(Array.from({ length: 15 }, (_, p) => nadiOfPada(p))).toEqual([0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2]);
  });
  it('has Raman\'s varna and vashya lists', () => {
    const inVarna = (v: number) => RAMAN_VARNA.flatMap((x, rashi) => (x === v ? [rashi] : []));
    expect([0, 1, 2, 3].map(inVarna)).toEqual([[3, 7, 11], [4, 6, 8], [0, 2, 10], [1, 5, 9]]);
    // His own example: Vrishabha with Makara or Kumbha, neither amenable to the other.
    for (const other of [9, 10]) {
      expect(RAMAN_VASHYA[1]).not.toContain(other);
      expect(RAMAN_VASHYA[other]).not.toContain(1);
    }
  });
});

describe('lists copied out of the sources by name', () => {
  const SIGNS = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
  const STARS = ('Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Makha Pubba Uttara Hasta '
    + 'Chitra Swati Vishakha Anuradha Jyeshtha Moola Purvashadha Uttarashadha Shravana Dhanishta Shatabhisha '
    + 'Poorvabhadra Uttarabhadra Revati').split(' ');

  it('Vashya, Raman p. 88', () => {
    const text = 'Aries: Leo Scorpio; Taurus: Cancer Libra; Gemini: Virgo; Cancer: Scorpio Sagittarius; Leo: Libra; '
      + 'Virgo: Pisces Gemini; Libra: Capricorn Virgo; Scorpio: Cancer; Sagittarius: Pisces; '
      + 'Capricorn: Aries Aquarius; Aquarius: Aries; Pisces: Capricorn';
    const printed = text.split('; ').map((entry) => {
      const [sign, amenable] = entry.split(': ');
      return [sign, amenable.split(' ').sort()];
    });
    expect(RAMAN_VASHYA.map((list, i) => [SIGNS[i], list.map((r) => SIGNS[r]).sort()])).toEqual(printed);
  });
  it('shared stars, VedAstro', () => {
    const named = (list: readonly number[]) => list.map((n) => STARS[n]);
    expect(named(SHARED_STAR_APPROVED)).toEqual('Rohini Ardra Makha Hasta Vishakha Shravana Uttarabhadra Revati'.split(' '));
    expect(named(SHARED_STAR_REJECTED)).toEqual('Bharani Ashlesha Swati Jyeshtha Moola Dhanishta Shatabhisha Poorvabhadra'.split(' '));
  });
  it('Rajju groups, Raman p. 89', () => {
    const group = (g: number) => STARS.filter((_, n) => rajjuOf(n) === g);
    expect(group(1)).toEqual(['Bharani', 'Pushya', 'Pubba', 'Anuradha', 'Purvashadha', 'Uttarabhadra']);
    expect(group(2)).toEqual(['Krittika', 'Punarvasu', 'Uttara', 'Vishakha', 'Uttarashadha', 'Poorvabhadra']);
    expect(group(4)).toEqual(['Mrigashira', 'Chitra', 'Dhanishta']);
  });
  it('Nadi columns, Raman pp. 91–92', () => {
    const column = (g: number) => STARS.filter((_, n) => nadiOfStar(n) === g);
    expect(column(0)).toEqual('Ashwini Ardra Punarvasu Uttara Hasta Jyeshtha Moola Shatabhisha Poorvabhadra'.split(' '));
    expect(column(1)).toEqual('Bharani Mrigashira Pushya Pubba Chitra Anuradha Purvashadha Dhanishta Uttarabhadra'.split(' '));
    expect(column(2)).toEqual('Krittika Rohini Ashlesha Makha Swati Vishakha Uttarashadha Shravana Revati'.split(' '));
  });
  it('changes the common Vashya group of Dhanu and Makara at 15 degrees', () => {
    // 0 Chatushpada, 1 Nara, 2 Jalachara
    expect([commonVashyaGroup(8, 14.9), commonVashyaGroup(8, 15)]).toEqual([1, 0]);
    expect([commonVashyaGroup(9, 14.9), commonVashyaGroup(9, 15)]).toEqual([0, 2]);
    expect(Array.from({ length: 8 }, (_, r) => commonVashyaGroup(r, 20))).toEqual([0, 0, 1, 2, 3, 1, 1, 4]);
  });
  it('wants the groom\'s star beyond the 9th for Stree Deergha, or at least beyond the 7th', () => {
    const level = (count: number) => extraKootas(star(0), star(count - 1)).streeDeergha.level;
    expect([7, 8, 9, 10].map(level)).toEqual(['low', 'partial', 'partial', 'good']);
  });
});

describe('all 11,664 pairs of padas', () => {
  it('stay inside each koota\'s range and 0 to 36', () => {
    for (const [b, g] of pairs) {
      const kootas = scoreKootas(b, g);
      expect(kootas.map((k) => k.id)).toEqual(KOOTAS);
      for (const k of kootas) {
        if (k.points < 0 || k.points > KOOTA_MAX[k.id]) throw new Error(`${k.id} ${k.points}`);
        if (k.common < 0 || k.common > KOOTA_MAX[k.id]) throw new Error(`${k.id} common ${k.common}`);
      }
      const total = kootas.reduce((t, k) => t + k.points, 0);
      if (total < 0 || total > 36) throw new Error(`total ${total}`);
    }
  });
  it('change only the directional kootas when bride and groom swap', () => {
    const changed = new Set<string>();
    for (const [b, g] of pairs) {
      const [one, two] = [points(b, g), points(g, b)];
      for (const id of KOOTAS) if (one[id] !== two[id]) changed.add(id);
    }
    expect([...changed].sort()).toEqual(['bhakoot', 'gana', 'tara', 'varna']);
  });
  it('fall on different sides of 18 in a fifth of cases when methods are compared', () => {
    const opposite = pairs.filter(([b, g]) => sum(b, g, 'points') >= 18 !== sum(b, g, 'common') >= 18);
    expect(opposite.length / pairs.length).toBeCloseTo(0.202, 2);
  });
  it('are excused for Nadi at the rates given in the blueprint', () => {
    const sameNadi = pairs.filter(([b, g]) => points(b, g).nadi === 0);
    expect(sameNadi.length).toBe(3888);
    const share = (test: (ids: string[]) => boolean) =>
      sameNadi.filter(([b, g]) => test(excusesFor(b, g).nadi)).length / sameNadi.length;
    expect(share((ids) => ids.some((e) => EXCUSE_SOURCE[e as keyof typeof EXCUSE_SOURCE] !== 'common'))).toBeCloseTo(0.589, 2);
    expect(share((ids) => ids.includes('nadi.sameRashiOtherStar') || ids.includes('nadi.sameStarOtherPada'))).toBeLessThan(0.12);
    for (const [b, g] of sameNadi) if (nadiOfStar(b.nakshatra) === 1) expect(excusesFor(b, g).nadi).toEqual([]);
  });
  it('list excuses only for checks that did not pass', () => {
    for (const [b, g] of pairs) {
      const [p, e, x] = [points(b, g), excusesFor(b, g), extraKootas(b, g)];
      if (p.nadi > 0 && e.nadi.length) throw new Error('nadi');
      if (p.bhakoot > 0 && e.bhakoot.length) throw new Error('bhakoot');
      if (p.maitri > 3 && e.maitri.length) throw new Error('maitri');
      if (!x.rajju.same && e.rajju.length) throw new Error('rajju');
    }
  });
});

describe('Raman\'s rules, case by case', () => {
  it('counts Bhakoot from the bride: groom 2nd to 6th is low, 7th to 12th is good', () => {
    // Ashwini 1 is the first pada of Mesha; step through the first pada of each rashi.
    const low = Array.from({ length: 12 }, (_, i) => points(PADAS[0], PADAS[i * 9]).bhakoot);
    expect(low.slice(1)).toEqual([0, 0, 0, 0, 0, 7, 7, 7, 7, 7, 7]);
  });
  it('treats a shared rashi and a shared star his way', () => {
    const outcome = (b: Placement, g: Placement) => scoreKootas(b, g).find((k) => k.id === 'bhakoot')!;
    expect(outcome(star(0, 1), star(0, 1))).toMatchObject({ points: 0, outcome: 'bhakoot.samePada' });
    expect(outcome(star(0, 1), star(0, 2))).toMatchObject({ points: 7, outcome: 'bhakoot.sameRashi' });
    expect(outcome(star(1, 1), star(1, 2))).toMatchObject({ points: 0, outcome: 'bhakoot.sameStar' });
    expect(excusesFor(star(1, 1), star(1, 2)).bhakoot).toEqual(['bhakoot.otherPada']);
  });
  it('asks for a Rakshasa bride\'s star beyond the 14th from the groom\'s', () => {
    // Groom Ashwini (Deva). Bride Chitra is the 14th star, Vishakha the 16th; both Rakshasa.
    expect(excusesFor(star(13, 1), star(0)).gana).not.toContain('gana.beyond14');
    expect(excusesFor(star(15, 1), star(0)).gana).toContain('gana.beyond14');
  });
  it('does not flag a Rakshasa groom with another bride', () => {
    const outcome = scoreKootas(star(0), star(2)).find((k) => k.id === 'gana')!;
    expect(outcome).toMatchObject({ points: 1, outcome: 'gana.rakshasaGroom' });
    expect(excusesFor(star(0), star(2)).gana).toEqual([]);
  });
  it('uses the navamsa lords for Graha Maitri, as in his Makha 2 and Satabhisha 2 example', () => {
    const [b, g] = [star(9, 2), star(23, 2)];
    expect([b.rashi, g.rashi]).toEqual([4, 10]);
    expect([b.navamsa, g.navamsa]).toEqual([1, 9]); // Taurus and Capricorn, as he writes
    expect(points(b, g).maitri).toBe(0);
    expect(excusesFor(b, g).maitri).toContain('maitri.navamsaLords');
  });
  it('reads his example couple, Mrigasira and Dhanishta, as he does', () => {
    const [b, g] = [star(4, 1), star(22, 1)];
    expect(extraKootas(b, g).vedha.afflicted).toBe(true);
    expect(points(b, g).nadi).toBe(0);
    expect(scoreKootas(b, g).find((k) => k.id === 'nadi')!.outcome).toBe('nadi.sameMadhya');
    expect(points(b, g).maitri).toBe(5); // Venus and Saturn: "Both are friends"
    expect(points(b, g).vashya).toBe(0);
  });
});

describe('Kuja Dosha', () => {
  it('follows his list for every house and rashi', () => {
    for (let rashi = 0; rashi < 12; rashi++) {
      for (let house = 1; house <= 12; house++) {
        let expected = 'clear';
        if ([2, 12, 4, 7, 8].includes(house)) {
          const spared =
            (house === 2 && [2, 5].includes(rashi)) || (house === 12 && [1, 6].includes(rashi)) ||
            (house === 4 && [0, 7].includes(rashi)) || (house === 7 && [9, 3].includes(rashi)) ||
            (house === 8 && [8, 11].includes(rashi)) || rashi === 4 || rashi === 10;
          expected = spared ? 'exempt' : 'dosha';
        }
        expect(kujaStatus(house, rashi), `house ${house} rashi ${rashi}`).toBe(expected);
      }
    }
  });
  it('lists the counteracting conditions', () => {
    expect(kujaDosha(groom).counters).toEqual([]);
    // His Kuja and Lagna are both in Meena, so Guru placed there meets two conditions at once.
    const chart = structuredClone(groom);
    chart.grahas.guru.rashi = 11;
    expect(kujaDosha(chart).counters).toEqual(['withGuru', 'guruInLagna']);
    // Without the dosha there is nothing to counteract.
    expect(kujaDosha(bride).counters).toEqual([]);
  });
});

describe('policy', () => {
  it('strict keeps every dosha, graded softens, raman cancels only on his own rules', () => {
    expect(applyPolicy(['nadi.sameLord'], 'strict')).toBe('active');
    expect(applyPolicy(['nadi.sameLord'], 'graded')).toBe('softened');
    expect(applyPolicy(['nadi.sameLord'], 'raman')).toBe('cancelled');
    expect(applyPolicy(['nadi.sameRashiOtherStar'], 'raman')).toBe('active');
    for (const policy of ['strict', 'graded', 'raman'] as const) expect(applyPolicy([], policy)).toBe('active');
  });
  it('never changes the points', () => {
    const totals = (['strict', 'graded', 'raman'] as const).map((policy) => matchCharts(bride, groom, { policy, nowMs: NOW }).total);
    expect(new Set(totals).size).toBe(1);
  });
  it('decides what an exception does to the overall result', () => {
    // 22 points, same Nadi and nothing else. Two of Raman's own exceptions apply: rashi and Rajju are good, and the
    // Nadis differ by pada.
    const [b, g] = ['1994-12-24T23:30:00Z', '1992-09-20T18:40:00Z'].map((utc) => computeChart(Date.parse(utc), 12.3, 76.65));
    const verdict = (policy: PariharaPolicy) => matchCharts(b, g, { policy, nowMs: NOW }).verdict;
    expect(PARIHARA_POLICIES).toEqual(['strict', 'graded', 'raman']);
    expect(PARIHARA_POLICIES.map((p) => verdict(p).concerns.map((c) => c.id))).toEqual([['nadi'], ['nadi'], ['nadi']]);
    expect(PARIHARA_POLICIES.map((p) => verdict(p).result)).toEqual(['fail', 'care', 'pass']);
    // Only the strict failure needs the note that an exception exists.
    expect(PARIHARA_POLICIES.map((p) => verdict(p).excusable)).toEqual([true, false, false]);
  });
  it('is strict unless told otherwise', () => {
    expect(matchCharts(bride, groom, { nowMs: NOW }).verdict.concerns.every((c) => c.state === 'active')).toBe(true);
  });
});

describe('overall result', () => {
  const concern = (id: ConcernId, state: DoshaState = 'active', excuses: ExcuseId[] = []): Concern => ({ id, state, excuses });
  const DECISIVE: ConcernId[] = ['score', 'nadi', 'bhakoot', 'gana', 'rajju', 'vedha'];
  const CAUTIONS: ConcernId[] = ['kujaBride', 'kujaGroom', 'dashaSandhi', 'yoni', 'maitri'];
  const of = (...concerns: Concern[]) => judge(30, concerns).result;

  it('calls the score low, medium or good at 18 and 25', () => {
    expect([0, 17.5, 18, 24.5, 25, 36].map(bandOf)).toEqual(['low', 'low', 'medium', 'medium', 'good', 'good']);
  });
  it('fails on a low score and on any dosha between the two Moons', () => {
    for (const id of DECISIVE) {
      expect(of(concern(id)), id).toBe('fail');
      expect(of(concern(id), ...CAUTIONS.map((c) => concern(c))), id).toBe('fail');
    }
  });
  it('never fails on Kuja Dosha, Dasha Sandhi, hostile yonis or enemy lords, alone or together', () => {
    for (const id of CAUTIONS) expect(of(concern(id)), id).toBe('care');
    expect(of(...CAUTIONS.map((id) => concern(id)))).toBe('care');
  });
  it('takes a softened dosha as a caution and a cancelled one as no problem', () => {
    for (const id of [...DECISIVE, ...CAUTIONS]) {
      expect([of(concern(id, 'softened')), of(concern(id, 'cancelled'))], id).toEqual(['care', 'pass']);
    }
    expect(of(concern('nadi', 'cancelled'), concern('rajju'))).toBe('fail');
  });
  it('passes when nothing was found, and always names every check', () => {
    const clear = judge(30, []);
    expect(checksOf(clear)).toEqual({
      score: 'pass', nadi: 'pass', bhakoot: 'pass', gana: 'pass', rajju: 'pass', vedha: 'pass', kuja: 'pass', dashaSandhi: 'pass',
      yoni: 'pass', maitri: 'pass',
    });
    expect([clear.result, clear.excusable]).toEqual(['pass', false]);
    // Kuja Dosha is one check, as bad as the partner who has more of it.
    expect(checksOf(judge(30, [concern('kujaBride', 'cancelled'), concern('kujaGroom')])).kuja).toBe('care');
  });
  it('mentions exceptions only when every dosha that fails the match has one', () => {
    const excused = (id: ConcernId) => concern(id, 'active', ['nadi.sameLord']);
    const excusable = (...concerns: Concern[]) => judge(30, concerns).excusable;
    expect(excusable(excused('nadi'))).toBe(true);
    expect(excusable(excused('nadi'), excused('bhakoot'), concern('kujaGroom'))).toBe(true);
    expect(excusable(excused('nadi'), concern('rajju'))).toBe(false);
    expect(excusable(excused('nadi'), concern('score'))).toBe(false);
    expect(excusable(excused('kujaGroom'))).toBe(false); // does not fail, so there is nothing to excuse
  });
});

describe('Dasha Sandhi', () => {
  const periods = (startMs: number, lengths: [DashaPeriod['lord'], number][]): DashaPeriod[] => {
    let ms = startMs;
    return lengths.map(([lord, years]) => {
      const p = { lord, startMs: ms, endMs: ms + years * DASHA_YEAR_MS };
      ms = p.endMs;
      return p;
    });
  };
  const from = Date.UTC(2026, 0, 1);

  it('grades changes by how close they are', () => {
    const b = periods(from, [['kuja', 5], ['rahu', 18], ['guru', 16]]);
    const near = (days: number) => periods(from + days * DAY_MS, [['shani', 5], ['budha', 40]]);
    expect(dashaSandhi(b, near(100), from)).toMatchObject([{ level: 'close' }]);
    expect(dashaSandhi(b, near(300), from)).toMatchObject([{ level: 'near' }]);
    expect(dashaSandhi(b, near(400), from)).toEqual([]);
  });
  it('looks only at the coming 50 years', () => {
    const b = periods(from - 10 * DASHA_YEAR_MS, [['kuja', 5], ['rahu', 18], ['guru', 60], ['shani', 19]]);
    expect(dashaChanges(b, from).map((c) => c.to)).toEqual(['guru']);
  });
  it('names the traditional junctions', () => {
    expect(namedJunction({ from: 'kuja', to: 'rahu' })).toBe('kujaRahu');
    expect(namedJunction({ from: 'rahu', to: 'guru' })).toBe('rahuBrihaspati');
    expect(namedJunction({ from: 'shukra', to: 'ravi' })).toBe('shukraAditya');
    expect(namedJunction({ from: 'guru', to: 'shani' })).toBe(null);
  });
});

describe('birth-time sensitivity', () => {
  const options = { ayanamsa: 'lahiri', node: 'mean' } as const;
  it('reports nothing it did not find and always checks both directions', () => {
    const s = sensitivity(bride, options);
    expect(s.shifted.map((x) => x.minutes)).toEqual([-5, 5]);
    for (const field of s.changes) expect(['rashi', 'nakshatra', 'pada', 'lagna', 'navamsaLagna']).toContain(field);
  });
  it('notices a Moon that is about to change star', () => {
    // Walk forward to the minute the nakshatra changes, then step back two minutes.
    let ms = bride.utcMs;
    const at = (t: number) => computeChart(t, ...PLACE).grahas.chandra.nakshatra;
    const first = at(ms);
    while (at(ms) === first) ms += 60_000;
    const chart = computeChart(ms - 2 * 60_000, ...PLACE);
    expect(chart.grahas.chandra.nakshatra).toBe(first);
    expect(sensitivity(chart, options).changes).toEqual(expect.arrayContaining(['nakshatra', 'pada']));
  });
  it('gives the range of totals a small error could produce', () => {
    const [b, g] = [sensitivity(bride, options), sensitivity(groom, options)];
    expect(totalRange(bride, b, groom, g)).toEqual({ min: 19, max: 19 });
    let ms = bride.utcMs;
    while (computeChart(ms, ...PLACE).grahas.chandra.nakshatra === 0) ms += 60_000;
    const edge = computeChart(ms - 60_000, ...PLACE);
    const { min, max } = totalRange(edge, sensitivity(edge, options), groom, g);
    expect(min).toBeLessThan(max);
    expect(totalPoints(edge, groom)).toBeGreaterThanOrEqual(min);
    expect(totalPoints(edge, groom)).toBeLessThanOrEqual(max);
  });
  it('gives the overall results a small error could produce, worst first', () => {
    const results = (b: Chart, g: Chart, how: MatchOptions = {}) =>
      possibleResults(b, sensitivity(b, options), g, sensitivity(g, options), { nowMs: NOW, ...how });
    const at = (birth: string, lat: number, lon: number) => computeChart(Date.parse(birth), lat, lon);
    expect(results(bride, groom)).toEqual(['fail']);
    // The groom's Kuja Dosha comes from the Lagna, which is about to change.
    const edge = [at('1998-11-14T22:43:00+05:30', 15.365, 75.124), at('1992-08-22T14:10:00+05:30', 12.298, 76.639)] as const;
    expect(matchCharts(...edge, { nowMs: NOW }).verdict.result).toBe('care');
    expect(results(...edge)).toEqual(['care', 'pass']);
    // The same Nadi and an exception: it depends on the policy.
    const nadi = [at('1994-12-24T23:30:00Z', 12.3, 76.65), at('1992-09-20T18:40:00Z', 12.3, 76.65)] as const;
    expect(PARIHARA_POLICIES.map((policy) => results(...nadi, { policy }))).toEqual([['fail'], ['care'], ['pass']]);
    // Nothing but Dasha Sandhi in 2027 and 2062: it depends on the day.
    const sandhi = [at('1998-12-01T08:30:00+05:30', 15.365, 75.124), at('1992-06-18T17:19:00+05:30', 12.972, 77.594)] as const;
    expect([results(...sandhi), results(...sandhi, { nowMs: Date.UTC(2063, 0, 1) })]).toEqual([['care'], ['pass']]);
  });
});
