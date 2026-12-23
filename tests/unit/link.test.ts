import { describe, expect, it } from 'vitest';
import { type Couple, decodeLink, encodeLink } from '../../src/share/link.ts';
import type { Birth } from '../../src/ui/birth.ts';

const birth = (change: Partial<Birth> = {}, zone = 'Asia/Kolkata', name = 'Mysuru'): Birth => ({
  name: '', local: { year: 1995, month: 8, day: 14, hour: 6, minute: 45 }, offsetMin: 330,
  place: { name: { en: name, kn: '' }, within: [], lat: 12.296, lon: 76.639, zone }, ...change,
});
const couple = (bride: Birth, groom: Birth): Couple => ({ bride, groom, options: { ayanamsa: 'lahiri', node: 'mean' } });
const GOOD = '#v=1&b=1995-08-14T06:45,12.296,76.639,330,Mysuru&g=1992-01-02T23:05,13.342,74.747,330,Udupi&ay=lahiri&nd=mean';

describe('share link', () => {
  it('looks as documented', () => {
    expect(encodeLink(couple(birth(), birth()), false)).toBe(
      '#v=1&b=1995-08-14T06:45,12.296,76.639,330,Mysuru&g=1995-08-14T06:45,12.296,76.639,330,Mysuru&ay=lahiri&nd=mean',
    );
  });

  it.each([
    couple(birth(), birth({ local: { year: 1900, month: 1, day: 1, hour: 0, minute: 0 }, offsetMin: 321.1667 })),
    couple(birth({ offsetMin: -300 }, 'America/New_York', 'New York City'), birth({}, 'Asia/Kolkata', '')),
    couple(birth({}, 'Asia/Kathmandu', 'Kathmandu'), birth({}, 'Asia/Kolkata', "Hanur (H) & Co. 100%")),
    { ...couple(birth(), birth()), options: { ayanamsa: 'kp', node: 'true' } } as Couple,
  ])('gives back what went in (%#)', (value) => {
    expect(decodeLink(encodeLink(value, false))).toEqual(value);
  });

  it('carries names only when asked', () => {
    const named = couple(birth({ name: 'ರಮ್ಯಾ & Co' }), birth({ name: '<b>Ravi</b>' }));
    const without = encodeLink(named, false);
    expect(without).not.toMatch(/bn=|gn=|Ravi/);
    expect(decodeLink(without)).toEqual(couple(birth(), birth()));
    expect(decodeLink(encodeLink(named, true))).toEqual(named);
  });

  it('is not broken by a comma in the name of the place', () => {
    const value = couple(birth({}, 'Asia/Kathmandu', 'Hosahalli, Tiptur'), birth());
    expect(decodeLink(encodeLink(value, false))).toMatchObject({ bride: { place: { name: { en: 'Hosahalli Tiptur' }, zone: 'Asia/Kathmandu' } } });
  });

  it('ignores addresses that are not share links', () => {
    for (const hash of ['', '#', '#top', '#b=1', '#x&v=1']) expect(decodeLink(hash), hash).toBeNull();
  });

  it.each([
    ['cut short', GOOD.slice(0, 60)],
    ['no groom', GOOD.replace(/&g=[^&]*/, '')],
    ['impossible date', GOOD.replace('1995-08-14', '1995-02-30')],
    ['impossible hour', GOOD.replace('T06:45', 'T24:00')],
    ['impossible minute', GOOD.replace('T06:45', 'T06:60')],
    ['a year before 1900', GOOD.replace('1995-08-14', '1899-08-14')],
    ['latitude too far north', GOOD.replace('12.296', '89')],
    ['longitude beyond 180', GOOD.replace('76.639', '-181')],
    ['longitude not a number', GOOD.replace('76.639', 'NaN')],
    ['huge offset', GOOD.replace(',330,Mysuru', ',999,Mysuru')],
    ['unknown time zone', GOOD.replace('Mysuru', 'Mysuru,Mars/Base')],
    ['something after the time zone', GOOD.replace('Mysuru', 'Mysuru,Asia/Kolkata,1')],
    ['unknown ayanamsa', GOOD.replace('lahiri', 'western')],
    ['unknown node', GOOD.replace('nd=mean', 'nd=other')],
    ['broken escape', GOOD.replace('Mysuru', '%E0%A4%A')],
    ['version zero', GOOD.replace('v=1', 'v=0')],
  ])('refuses a damaged link: %s', (_, hash) => {
    expect(decodeLink(GOOD)).toMatchObject({ bride: { place: { lat: 12.296 } } });
    expect(decodeLink(hash)).toBe('damaged');
  });

  it('recognises a link from a newer version', () => {
    expect(decodeLink(GOOD.replace('v=1', 'v=2'))).toBe('newer');
  });

  it('never throws or lets a bad value through, whatever the link', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const bits = ['%', '&', '=', ',', '#', '<', '9', '-', 'T', ':', '\u0000', '𝒳', '__proto__=1&', '%00', ''];
    let accepted = 0;
    for (let i = 0; i < 20_000; i++) {
      const at = random(GOOD.length - 4) + 4;
      const link = decodeLink(GOOD.slice(0, at) + bits[random(bits.length)] + GOOD.slice(at + random(4)));
      if (link === null || typeof link === 'string') continue;
      accepted++;
      for (const { place, local, offsetMin } of [link.bride, link.groom]) {
        expect(Math.abs(place.lat) <= 66 && Math.abs(place.lon) <= 180 && Math.abs(offsetMin) <= 900).toBe(true);
        expect(Number.isFinite(Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute))).toBe(true);
        expect(place.name.en).not.toMatch(/[\u0000-\u001f]/);
      }
    }
    expect(accepted).toBeGreaterThan(100);
  });
});
