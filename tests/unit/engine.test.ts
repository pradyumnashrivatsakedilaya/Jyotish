import { describe, expect, it } from 'vitest';
import { type AyanamsaId, meanAyanamsa } from '../../src/engine/ayanamsa.ts';
import { computeChart } from '../../src/engine/chart.ts';
import { skyAt } from '../../src/engine/ephemeris.ts';
import { type Graha, countFrom, fromPadaIndex, placeLongitude } from '../../src/engine/zodiac.ts';
import horizons from '../golden/horizons.json';
import swiss from '../golden/swiss.json';
import { PUBLISHED } from '../fixtures/published-charts.ts';

const arcsec = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180) * 3600;
const column = Object.fromEntries(swiss.columns.map((name, i) => [name, i]));

describe('positions against Swiss Ephemeris 3 (500 charts)', () => {
  const charts = swiss.charts.map((row) => ({
    row,
    mean: computeChart(row[0], row[1], row[2]),
    trueNode: computeChart(row[0], row[1], row[2], { ayanamsa: 'lahiri', node: 'true' }),
  }));
  const worst = (name: string, of: (c: (typeof charts)[number]) => number) =>
    Math.max(...charts.map((c) => arcsec(of(c), c.row[column[name]])));

  it.each<[Graha, number]>([
    ['ravi', 5], ['chandra', 10], ['kuja', 25], ['budha', 25], ['guru', 25], ['shukra', 30], ['shani', 25],
  ])('%s stays within %i arcseconds', (graha, limit) => {
    expect(worst(graha, (c) => c.mean.grahas[graha].lon)).toBeLessThan(limit);
  });

  it('Lagna stays within 1 arcsecond', () => {
    expect(worst('lagna', (c) => c.mean.lagna.lon)).toBeLessThan(1);
  });

  it('mean and true Rahu match', () => {
    expect(worst('meanNode', (c) => c.mean.grahas.rahu.lon)).toBeLessThan(0.5);
    expect(worst('trueNode', (c) => c.trueNode.grahas.rahu.lon)).toBeLessThan(40);
  });

  it('gives the same nakshatra and pada everywhere except within 10 arcseconds of a cusp', () => {
    for (const { row, mean } of charts) {
      const reference = row[column.chandra];
      const pada = 10 / 3;
      const toCusp = Math.min(reference % pada, pada - (reference % pada)) * 3600;
      if (toCusp > 10) expect(mean.grahas.chandra.padaIndex).toBe(placeLongitude(reference).padaIndex);
    }
  });

  it('gives the same Lagna rashi and navamsa', () => {
    const different = charts.filter(
      ({ row, mean }) => mean.lagna.padaIndex !== placeLongitude(row[column.lagna]).padaIndex,
    );
    expect(different).toHaveLength(0);
  });
});

describe('positions against NASA JPL Horizons', () => {
  it.each(horizons.rows as [Exclude<Graha, 'rahu' | 'ketu'>, number, number][])(
    '%s at %i', (graha, ms, longitude) => {
      expect(arcsec(skyAt(ms).longitude[graha], longitude)).toBeLessThan(graha === 'chandra' ? 10 : 30);
    },
  );
});

describe('charts printed by other software', () => {
  it.each(PUBLISHED)('$name', ({ utc, lat, lon, lagna, grahas, toleranceArcsec }) => {
    const chart = computeChart(Date.parse(utc), lat, lon);
    for (const [graha, longitude] of Object.entries(grahas)) {
      expect(arcsec(chart.grahas[graha as Graha].lon, longitude), graha).toBeLessThan(toleranceArcsec);
    }
    expect(arcsec(chart.lagna.lon, lagna), 'lagna').toBeLessThan(toleranceArcsec);
    expect(arcsec(chart.grahas.ketu.lon, chart.grahas.rahu.lon + 180)).toBeLessThan(0.001);
  });
});

describe('ayanamsa', () => {
  it.each(swiss.ayanamsa as [AyanamsaId, number, number][])('%s at %i', (id, ms, degrees) => {
    expect(Math.abs(meanAyanamsa(skyAt(ms).T, id) - degrees) * 3600).toBeLessThan(0.05);
  });
});

describe('zodiac grid', () => {
  it('derives rashi, nakshatra, pada and navamsa from one number', () => {
    for (let p = 0; p < 108; p++) {
      const at = placeLongitude(p * (10 / 3) + 1);
      expect(at.padaIndex).toBe(p);
      expect(at.rashi).toBe(Math.floor((p * (10 / 3) + 1) / 30));
      expect(at.nakshatra).toBe(Math.floor((p * (10 / 3) + 1) / (40 / 3)));
      expect(fromPadaIndex(p)).toEqual({
        nakshatra: at.nakshatra, pada: at.pada, rashi: at.rashi, navamsa: at.navamsa,
      });
    }
  });

  it('starts the navamsa from the right rashi for each element', () => {
    // Fire signs start at Mesha, earth at Makara, air at Tula, water at Karka.
    const starts = [0, 9, 6, 3];
    for (let rashi = 0; rashi < 12; rashi++) {
      expect(placeLongitude(rashi * 30 + 0.5).navamsa).toBe(starts[rashi % 4]);
    }
  });

  it('puts exact cusps in the sign and star that begin there', () => {
    expect(placeLongitude(30)).toMatchObject({ rashi: 1, pada: 2, degree: 0 });
    expect(placeLongitude(40)).toMatchObject({ rashi: 1, nakshatra: 3, pada: 1 });
    expect(placeLongitude(360)).toMatchObject({ rashi: 0, nakshatra: 0, pada: 1 });
    expect(placeLongitude(-1e-12)).toMatchObject({ rashi: 11, nakshatra: 26, pada: 4 });
  });

  it('counts inclusively', () => {
    expect(countFrom(0, 0, 12)).toBe(1);
    expect(countFrom(0, 9, 27)).toBe(10);
    expect(countFrom(11, 0, 12)).toBe(2);
  });
});
