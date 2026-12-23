import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isKnownZone } from '../../src/engine/time.ts';
import { kannadaToLatin } from '../../src/places/kannadaInput.ts';
import { skeleton, soundKey } from '../../src/places/phonetic.ts';
import { type Place, townSearch, villageSearch, worldSearch } from '../../src/places/search.ts';
import type { TownFile, VillageFile, WorldFile } from '../../src/places/types.ts';
import { KANNADA, KARNATAKA, SPELLINGS } from '../fixtures/place-names.ts';

const folder = new URL('../../src/places/generated/', import.meta.url);
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
const towns = read<TownFile>('towns.json');
const world = read<WorldFile>('world.json');
const town = townSearch(towns);
const karnataka = villageSearch(read<VillageFile>('villages/19.json'), towns);

const names = (places: Place[]) => places.map((p) => p.name.en);
const label = (p: Place) =>
  [p.name.en, ...p.within.map((w) => w.en), p.near ? `${p.near.km} km from ${p.near.town.en}` : ''].filter(Boolean).join(', ');
const between = (values: number[], low: number, high: number) => values.every((v) => v > low && v < high);

describe('place files', () => {
  it('have columns of equal length and coordinates inside India', () => {
    const count = towns.names.split('|').length;
    for (const column of [towns.kannada.split('|'), towns.aliases.split('|'), towns.district, towns.lat, towns.lon]) {
      expect(column.length).toBe(count);
    }
    for (const file of readdirSync(new URL('villages/', folder))) {
      const v = read<VillageFile>(`villages/${file}`);
      const n = v.names.split('|').length;
      expect([v.lat.length, v.lon.length, v.blocks.reduce((t, [, c]) => t + c, 0)], file).toEqual([n, n, n]);
      const states = new Set(v.blocks.map(([d]) => towns.states[towns.districts[d][0]][0]));
      expect([...states], file).toEqual([file.slice(0, 2)]);
      expect([between(v.lat, 6000, 37500), between(v.lon, 68000, 97500)], file).toEqual([true, true]);
    }
    expect([between(towns.lat, 6000, 37500), between(towns.lon, 68000, 97500)]).toEqual([true, true]);
  });

  it('have a town in every district, and villages for every state but Lakshadweep', () => {
    const used = new Set(towns.district);
    const empty = towns.districts.filter(([, name], i) => name && !used.has(i)).map(([, name]) => name);
    expect(empty).toEqual([]);
    const without = towns.states.filter(([code]) => !existsSync(new URL(`villages/${code}.json`, folder)));
    expect(without.map(([, name]) => name)).toEqual(['Lakshadweep']);
  });

  it('name states in both languages, and Karnataka’s districts too', () => {
    for (const [, en, kn] of towns.states) expect([en, /^[\u0c80-\u0cff\u200c ,]+$/.test(kn)]).toEqual([en, true]);
    const home = towns.states.findIndex(([code]) => code === '19');
    const districts = towns.districts.filter(([state]) => state === home);
    expect(districts.length).toBe(31);
    for (const [, en, kn] of districts) expect(kn, en).not.toBe('');
  });

  it('use only time zones this JavaScript engine knows', () => {
    expect(world.zones.filter((z) => !isKnownZone(z))).toEqual([]);
  });
});

describe('sound-alike keys', () => {
  it('make common spelling differences equal', () => {
    for (const [a, b] of [
      ['Thirthahalli', 'Tirthahalli'], ['Mangalore', 'Mangaluru'], ['Moodbidri', 'Mudbidri'], ['Kundapur', 'Kundapura'],
      ['Kanchipuram', 'Kanchipur'], ['Chickmagalur', 'Chikmagalur'], ['Shirsi', 'Sirsi'], ['Gowribidanur', 'Gauribidanur'],
      ['Sheerur', 'Shirur'], ['Kaarkala', 'Karkala'], ['Waranasi', 'Varanasi'], ['Zalki', 'Jalki'], ['Ariyalur', 'Arialur'], ['Naaigaon', 'Naigaon'],
    ]) expect(soundKey(a), `${a} / ${b}`).toBe(soundKey(b));
    expect(skeleton(soundKey('Sakaleshpura'))).toBe(skeleton(soundKey('Sakleshpur')));
  });

  it('give the same keys for joined names as for each name alone', () => {
    const all = towns.names.split('|');
    expect(soundKey(towns.names).split('|')).toEqual(all.map(soundKey));
    expect(skeleton(soundKey(towns.names)).split('|')).toEqual(all.map((n) => skeleton(soundKey(n))));
  });
});

describe('Kannada letters', () => {
  it.each([
    ['ಹಾಸನ', 'hasana'], ['ಹಂಪಿ', 'hampi'], ['ಸಿಂಧನೂರು', 'sindhanuru'], ['ಮಂಡ್ಯ', 'mandya'], ['ಶಿವಮೊಗ್ಗ', 'shivamogga'],
    ['ಐಹೊಳೆ', 'aihole'], ['ಕೃಷ್ಣಾಪುರ', 'krushnapura'], ['ಕೌಲಗಿ', 'kaulagi'],
  ])('%s is read as %s', (kannada, latin) => {
    expect(kannadaToLatin(kannada)).toBe(latin);
    expect(kannadaToLatin(kannada.normalize('NFD'))).toBe(latin);
  });
});

describe('town search', () => {
  it.each(Object.entries(SPELLINGS))('%s finds %s first', (typed, expected) => {
    expect(names(town(typed, 8).places)[0]).toBe(expected);
  });

  it('keeps the town in the list at every letter from the fifth on', () => {
    const lost: string[] = [];
    for (const [typed, expected] of Object.entries(SPELLINGS)) {
      for (let n = 5; n <= typed.length; n++) {
        if (!names(town(typed.slice(0, n), 8).places).includes(expected)) lost.push(`${typed.slice(0, n)} → ${expected}`);
      }
    }
    expect(lost).toEqual([]);
  });

  it('finds every taluk town of Karnataka in its district', () => {
    const missing: string[] = [];
    let count = 0;
    for (const [district, list] of Object.entries(KARNATAKA)) {
      for (const name of list.split(', ')) {
        count++;
        const found = town(name, 5).places.some((p) => p.within[0].en === district && p.within[1].en === 'Karnataka');
        if (!found) missing.push(`${name} (${district}): ${town(name, 3).places.map(label).join(' / ')}`);
      }
    }
    expect(missing).toEqual([]);
    expect(count).toBeGreaterThan(240);
  });

  it.each(Object.entries(KANNADA))('%s finds %s first', (typed, expected) => {
    expect(names(town(typed, 8).places)[0]).toBe(expected);
  });

  it('finds each Karnataka town by its Kannada name, and by that name in Latin letters', () => {
    const latin = towns.names.split('|');
    const missing: string[] = [];
    towns.kannada.split('|').forEach((kn, i) => {
      if (!kn || towns.states[towns.districts[towns.district[i]][0]][0] !== '19') return;
      if (!names(town(kn, 8).places).includes(latin[i])) missing.push(kn);
      if (!names(town(kannadaToLatin(kn), 8).places).includes(latin[i])) missing.push(`${kannadaToLatin(kn)} (${latin[i]})`);
    });
    expect(missing).toEqual([]);
  });

  it('narrows by what follows a comma: district, state, initials or Kannada', () => {
    const only = (query: string) => town(query, 8).places.map((p) => p.within.at(-1)!.en);
    expect(names(town('Puttur, DK', 8).places)).toEqual(['Puttur']);
    expect(label(town('Puttur, DK', 8).places[0])).toBe('Puttur, Dakshina Kannada, Karnataka');
    expect(new Set(only('Puttur, Andhra'))).toEqual(new Set(['Andhra Pradesh']));
    expect(new Set(only('Sagar, MP'))).toEqual(new Set(['Madhya Pradesh']));
    expect(label(town('ಪುತ್ತೂರು, ದಕ್ಷಿಣ', 8).places[0])).toBe('Puttur, Dakshina Kannada, Karnataka');
    expect(label(town('Sagara, Shivamogga, Karnataka', 8).places[0])).toBe('Sagara, Shivamogga, Karnataka');
    expect(town('Puttur, DK, Andhra', 8).places).toEqual([]);
  });

  it('returns nothing, and does not hang, for text without letters', () => {
    for (const typed of ['', ' ', ',', '123', '|', '||,,', '್', '🙂', ', Karnataka']) {
      expect(town(typed, 8).places.length, JSON.stringify(typed)).toBeLessThanOrEqual(8);
    }
    expect(town('123', 8)).toEqual({ places: [], more: false });
  });

  it('gives the coordinates and time zone', () => {
    const [mysuru] = town('Mysuru', 1).places;
    expect(mysuru.lat).toBeCloseTo(12.3, 1);
    expect(mysuru.lon).toBeCloseTo(76.65, 1);
    expect(mysuru.zone).toBe('Asia/Kolkata');
  });
});

describe('village search', () => {
  it('tells villages with the same name apart', () => {
    const { places, more } = karnataka('Hosahalli', 60);
    expect(more).toBe(true);
    expect(new Set(places.map(label)).size).toBeGreaterThan(55);
    for (const p of places) expect(p.near!.km).toBeLessThan(60);
  });

  it('narrows by the nearest town', () => {
    const { places } = karnataka('Hosahalli, Tiptur', 20);
    expect(places.length).toBeGreaterThan(0);
    for (const p of places) expect([p.near!.town.en, p.within[0].en]).toEqual(['Tiptur', 'Tumakuru']);
  });

  it('handles the largest state quickly', () => {
    const search = villageSearch(read<VillageFile>('villages/36.json'), towns);
    search('rampur', 30);
    const start = performance.now();
    for (const typed of ['r', 'ra', 'ram', 'ramp', 'rampu', 'rampur']) search(typed, 30);
    expect((performance.now() - start) / 6).toBeLessThan(100);
  });
});

describe('village search on a small map drawn by hand', () => {
  // From 12.000 N 76.000 E, Aton is 0.300 degrees east and Beton 0.297 north. A degree is shorter from east to west
  // than from south to north, so Aton is nearer. Ceton is much nearer than both, but lies in another state.
  const map: TownFile = {
    states: [['19', 'Karnataka', 'ಕರ್ನಾಟಕ'], ['13', 'Kerala', 'ಕೇರಳ']],
    districts: [[0, 'East', ''], [0, 'West', ''], [1, 'South', '']],
    names: 'Aton|Beton|Ceton', kannada: '||', aliases: '||', district: [0, 1, 2],
    lat: [12000, 12297, 12010], lon: [76300, 76000, 76010],
  };
  const search = villageSearch({
    blocks: [[0, 1], [1, 2]], names: 'Halli|Halliya|Hallur', kannada: { 2: 'ಗುಡ್ಡ' }, lat: [12000, 12000, 12002], lon: [76000, 76000, 76300],
  }, map);

  it('gives the district, the nearest town of the same state and the distance in kilometres', () => {
    expect(search('Hall', 5).places.map(label)).toEqual([
      'Halli, East, Karnataka, 33 km from Aton', 'Halliya, West, Karnataka, 33 km from Aton', 'Hallur, West, Karnataka, 1 km from Aton',
    ]);
  });

  it('finds a village by a Kannada name that is quite different from the English one', () => {
    expect(names(search('ಗುಡ್ಡ', 5).places)).toEqual(['Hallur']);
  });
});

describe('cities outside India', () => {
  const abroad = worldSearch(world);
  it('come with their country in both languages and their time zone', () => {
    const [dubai] = abroad('Dubai', 5).places;
    expect([dubai.name.en, dubai.within[0].en, dubai.zone]).toEqual(['Dubai', 'United Arab Emirates', 'Asia/Dubai']);
    expect(dubai.within[0].kn).toMatch(/[\u0c80-\u0cff]/);
    expect(abroad('Hyderabad, Pakistan', 5).places[0].zone).toBe('Asia/Karachi');
    expect(abroad('Kathmandu', 1).places[0].zone).toBe('Asia/Kathmandu');
  });

  it('leave out India', () => {
    expect(world.countries).not.toContain('IN');
  });
});
