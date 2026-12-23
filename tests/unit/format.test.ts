import { describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/en.ts';
import { kn } from '../../src/i18n/kn.ts';
import { birthTime, coordinates, dayOf, daysBetween, degrees, placeName, points, shortDay, titled } from '../../src/ui/format.ts';

describe('numbers', () => {
  it.each([[0, '0°00′'], [4.8167, '4°49′'], [29.9999, '29°59′'], [0.0166, '0°00′'], [15, '15°00′']])('%d degrees read %s', (value, text) => {
    expect(degrees(value)).toBe(text);
  });

  it('shows half points only when there are any', () => {
    expect([19, 19.5, 0].map(points)).toEqual(['19', '19.5', '0']);
  });

  it('names the side of the equator and of Greenwich', () => {
    expect(coordinates(en, { lat: 12.298, lon: 76.639 })).toBe('12.30° N, 76.64° E');
    expect(coordinates(en, { lat: -33.87, lon: -70.6 })).toBe('33.87° S, 70.60° W');
  });
});

describe('dates', () => {
  const birth = { year: 1996, month: 8, day: 14, hour: 6, minute: 5 };
  it('come with the right weekday in both languages', () => {
    // 14 August 1996 was a Wednesday, 29 February 2000 a Tuesday.
    expect(birthTime(en, birth)).toMatch(/^Wednesday, 14 August 1996, .*6:05/);
    expect(birthTime(kn, birth)).toMatch(/^ಬುಧವಾರ, 14 ಆಗಸ್ಟ್ 1996, .*6:05/);
    expect(shortDay(en, { year: 2000, month: 2, day: 29 })).toBe('29 February (Tuesday)');
  });

  it('follow the clock of the place, not that of the device', () => {
    const lateInLondon = Date.UTC(1999, 11, 31, 20, 0);
    expect(dayOf(lateInLondon, 330)).toEqual({ year: 2000, month: 1, day: 1 });
    expect(dayOf(lateInLondon, -300)).toEqual({ year: 1999, month: 12, day: 31 });
  });
});

describe('days between two dates', () => {
  it('are counted as on a calendar, in either direction', () => {
    const [september, march] = [{ year: 2070, month: 9, day: 16 }, { year: 2071, month: 3, day: 9 }];
    expect([daysBetween(september, march), daysBetween(march, september), daysBetween(march, march)]).toEqual([174, 174, 0]);
    expect(daysBetween({ year: 2028, month: 2, day: 28 }, { year: 2028, month: 3, day: 1 })).toBe(2);
  });
});

describe('names', () => {
  const place = { name: { en: 'Karkala', kn: 'ಕಾರ್ಕಳ' }, within: [{ en: 'Udupi', kn: 'ಉಡುಪಿ' }], lat: 13.2, lon: 75, zone: 'Asia/Kolkata' };
  it('use the language asked for, and English where no Kannada name is known', () => {
    expect(placeName(kn, place)).toBe('ಕಾರ್ಕಳ, ಉಡುಪಿ');
    expect(placeName(en, place)).toBe('Karkala, Udupi');
    expect(placeName(kn, { ...place, name: { en: 'Karkala', kn: '' } })).toBe('Karkala, ಉಡುಪಿ');
    expect(placeName(en, { ...place, name: { en: '', kn: '' } })).toBe('13.20° N, 75.00° E');
  });
  it('are added to the title only when given', () => {
    expect([titled('Bride', 'Asha'), titled('Bride', '')]).toEqual(['Bride: Asha', 'Bride']);
  });
});
