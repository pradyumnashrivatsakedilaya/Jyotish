import { describe, expect, it } from 'vitest';
import type { Place } from '../../src/places/search.ts';
import { type BirthInput, EMPTY_INPUT, clockNotice, clockOf, needsNight, readBirth, readClock, toInput } from '../../src/ui/birth.ts';

const at = (zone: string, lat: number, lon: number, en = 'Town'): Place => ({ name: { en, kn: '' }, within: [], lat, lon, zone });
const MYSURU = at('Asia/Kolkata', 12.296, 76.639, 'Mysuru');
const NEW_YORK = at('America/New_York', 40.714, -74.006, 'New York City');
const NOW = Date.parse('2026-12-23T12:00:00Z');

const typed = (change: Partial<BirthInput> = {}): BirthInput => ({
  ...EMPTY_INPUT, day: '14', month: '8', year: '1995', hour: '6', minute: '45', clock: 'am', place: MYSURU, ...change,
});
const read = (change: Partial<BirthInput> = {}) => readBirth(typed(change), NOW);

describe('reading the form', () => {
  it('reads an ordinary birth', () => {
    expect(read({ name: '  ರಮ್ಯಾ ' }).birth).toEqual({
      name: 'ರಮ್ಯಾ', local: { year: 1995, month: 8, day: 14, hour: 6, minute: 45 }, offsetMin: 330, place: MYSURU,
    });
  });

  it.each([
    ['12', 'am', 0], ['1', 'am', 1], ['11', 'am', 11], ['12', 'pm', 12], ['1', 'pm', 13], ['11', 'pm', 23],
    ['0', 'h24', 0], ['12', 'h24', 12], ['23', 'h24', 23],
  ] as const)('reads %s %s as hour %i', (hour, clock, expected) => {
    expect(readClock(typed({ hour, clock }))?.hour).toBe(expected);
  });

  it.each([
    ['0', '', 'h24'], ['00', '', 'h24'], ['13', '', 'h24'], ['೧೩', '', 'h24'], ['23', '', 'h24'],
    // Could be morning or evening, so these must be answered.
    ['07', '', ''], ['7', '', ''], ['1', '', ''], ['12', '', ''], ['', '', ''],
    // An answer given is never changed.
    ['13', 'pm', 'pm'], ['0', 'am', 'am'], ['7', 'h24', 'h24'],
  ] as const)('hour "%s" with "%s" chosen counts as "%s"', (hour, clock, expected) => {
    expect(clockOf(typed({ hour, clock }))).toBe(expected);
  });

  it('needs no choice for hours that only exist on a 24-hour clock', () => {
    expect(readClock(typed({ hour: '19', clock: '' }))?.hour).toBe(19);
    expect(readClock(typed({ hour: '00', clock: '' }))?.hour).toBe(0);
  });

  it('accepts Kannada numerals', () => {
    expect(readClock(typed({ day: '೧೪', year: '೧೯೯೫', hour: '೬', minute: '೪೫' }))).toEqual(readClock(typed()));
  });

  it.each([
    [{ day: '' }, 'date.missing'], [{ month: '' }, 'date.missing'], [{ year: 'abcd' }, 'date.missing'],
    [{ day: '31', month: '2' }, 'date.unreal'], [{ day: '29', month: '2', year: '1900' }, 'date.unreal'],
    [{ year: '95' }, 'date.range'], [{ year: '1899' }, 'date.range'], [{ year: '2027' }, 'date.range'],
    [{ hour: '' }, 'time.missing'], [{ minute: '-5' }, 'time.missing'], [{ minute: '60' }, 'time.unreal'],
    [{ hour: '13' }, 'time.unreal'], [{ hour: '0' }, 'time.unreal'], [{ hour: '24', clock: 'h24' }, 'time.unreal'],
    [{ clock: '' }, 'time.clock'], [{ hour: '07', clock: '' }, 'time.clock'], [{ place: null }, 'place.missing'],
    [{ where: 'coordinates' }, 'place.coordinates.missing'], [{ where: 'coordinates', latitude: '95' }, 'place.coordinates.missing'],
    [{ where: 'coordinates', longitude: '76' }, 'place.coordinates.missing'],
    [{ where: 'coordinates', latitude: '67', longitude: '20' }, 'place.latitude'],
    [{ where: 'coordinates', latitude: '-67', longitude: '20' }, 'place.latitude'],
    [{ where: 'coordinates', latitude: '12.3', longitude: '181' }, 'place.longitude'],
    [{ where: 'coordinates', latitude: '12,3', longitude: '76' }, 'place.latitude'],
  ] as [Partial<BirthInput>, string][])('%j gives %s', (change, error) => {
    const { birth, errors } = read(change);
    expect(birth).toBeNull();
    expect(errors).toContain(error);
  });

  it('accepts 29 February in a leap year', () => {
    expect(read({ day: '29', month: '2', year: '2000' }).birth?.local.day).toBe(29);
  });

  it('reports every problem at once', () => {
    expect(readBirth(EMPTY_INPUT, NOW).errors).toEqual(['date.missing', 'time.missing', 'place.missing']);
  });

  it('takes typed coordinates and their time zone', () => {
    const { birth } = read({ where: 'coordinates', place: null, latitude: '-33.87', longitude: '151.21', zone: 'Australia/Sydney' });
    expect(birth).toMatchObject({ offsetMin: 600, place: { lat: -33.87, lon: 151.21, name: { en: '' } } });
  });
});

describe('births after midnight', () => {
  const night = { hour: '1', minute: '20', clock: 'am' } as const;

  it('must say which night it was', () => {
    expect(read(night).errors).toEqual(['night.missing']);
    expect(needsNight(readClock(typed({ hour: '5', minute: '59' })))).toBe(true);
    expect(needsNight(readClock(typed({ hour: '6', minute: '0' })))).toBe(false);
  });

  it('keep the date, or move it one day', () => {
    expect(read({ ...night, night: 'dateIsRight' }).birth?.local).toMatchObject({ month: 8, day: 14, hour: 1 });
    expect(read({ ...night, night: 'dateIsNext' }).birth?.local).toMatchObject({ month: 8, day: 15, hour: 1 });
    expect(read({ ...night, day: '31', month: '12', year: '1999', night: 'dateIsNext' }).birth?.local)
      .toMatchObject({ year: 2000, month: 1, day: 1 });
  });

  it('ignore an old answer once the time is no longer at night', () => {
    expect(read({ hour: '7', night: 'dateIsNext' }).birth?.local.day).toBe(14);
  });
});

describe('unusual clocks', () => {
  it('knows India’s war time', () => {
    const { birth } = read({ year: '1943' });
    expect(birth?.offsetMin).toBe(390);
    expect(clockNotice(birth!)).toBe('warTime');
    expect(clockNotice(read({ year: '1946' }).birth!)).toBeNull();
  });

  it('notices clock changes abroad', () => {
    const ny = (month: string, day: string, hour: string) =>
      clockNotice(read({ year: '1995', month, day, hour, minute: '30', night: 'dateIsRight', place: NEW_YORK }).birth!);
    expect(ny('10', '29', '1')).toBe('repeated');
    expect(ny('4', '2', '2')).toBe('skipped');
    expect(ny('7', '4', '2')).toBeNull();
  });
});

describe('filling the form from a birth', () => {
  it.each([
    typed(), typed({ hour: '12', clock: 'pm' }), typed({ hour: '12', minute: '5', clock: 'am', night: 'dateIsRight' }),
    typed({ hour: '9', clock: 'pm', where: 'abroad', place: NEW_YORK }),
    typed({ where: 'coordinates', place: null, latitude: '27.7', longitude: '85.32', zone: 'Asia/Kathmandu' }),
  ])('gives the same birth back (%#)', (input) => {
    const { birth } = readBirth(input, NOW);
    expect(birth).not.toBeNull();
    expect(readBirth(toInput(birth!), NOW).birth).toEqual(birth);
    expect(toInput(birth!).where).toBe(input.where);
  });
});
