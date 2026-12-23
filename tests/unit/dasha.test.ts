import { describe, expect, it } from 'vitest';
import { computeChart } from '../../src/engine/chart.ts';
import { DASHA_ORDER, DASHA_YEARS, DASHA_YEAR_MS, DAY_MS, vimshottari } from '../../src/engine/dasha.ts';

describe('Vimshottari', () => {
  it('has nine lords and 120 years', () => {
    expect(new Set(DASHA_ORDER).size).toBe(9);
    expect(Object.values(DASHA_YEARS).reduce((a, b) => a + b)).toBe(120);
  });

  it('starts from the lord of the birth star', () => {
    const lords = Array.from({ length: 27 }, (_, n) => vimshottari((n + 0.5) * (40 / 3), 0).balance.lord);
    expect(lords.slice(0, 9)).toEqual([...DASHA_ORDER]);
    expect(lords.slice(9, 18)).toEqual(lords.slice(0, 9));
    expect(lords.slice(18)).toEqual(lords.slice(0, 9));
  });

  it('gives the full dasha at the start of a star and half in the middle', () => {
    expect(vimshottari(0, 0).balance).toMatchObject({ lord: 'ketu', totalYears: 7, years: 7, months: 0, days: 0 });
    expect(vimshottari(20, 0).balance).toMatchObject({ lord: 'shukra', years: 10, months: 0, days: 0 });
  });

  it('runs without gaps', () => {
    const { periods } = vimshottari(123.456, Date.UTC(1995, 7, 14));
    for (let i = 1; i < periods.length; i++) expect(periods[i].startMs).toBe(periods[i - 1].endMs);
    expect(periods[9].endMs - periods[0].endMs).toBeCloseTo(120 * DASHA_YEAR_MS, -3);
  });

  it('matches the dates AstroSage prints for 24 Apr 1973, 14:25 IST, Mumbai', () => {
    const birth = Date.parse('1973-04-24T08:55:00Z');
    const { chandra } = computeChart(birth, 18 + 58 / 60, 72 + 50 / 60).grahas;
    const { balance, periods } = vimshottari(chandra.lon, birth);
    expect(balance).toMatchObject({ lord: 'shukra', years: 2, months: 0 });
    expect(Math.abs(balance.days - 21)).toBeLessThanOrEqual(3);
    const printed = ['1975-05-15', '1981-05-15', '1991-05-15', '1998-05-15', '2016-05-15', '2032-05-15'];
    printed.forEach((date, i) => {
      expect(Math.abs(periods[i].endMs - Date.parse(date)) / DAY_MS, date).toBeLessThan(4);
    });
  });
});
