/**
 * Finds places by name, however the name is spelled, in Latin or Kannada letters.
 * Anything after a comma narrows the result: "Hosahalli, Tiptur" or "Puttur, DK".
 */
import { INDIA_ZONE } from '../engine/time.ts';
import { hasKannada, kannadaToLatin } from './kannadaInput.ts';
import { plain, skeleton, soundKey } from './phonetic.ts';
import type { TownFile, VillageFile, WorldFile } from './types.ts';

/** GeoNames code of Karnataka, whose towns come first among equals. */
export const HOME_STATE = '19';

export interface Label {
  en: string;
  /** Empty when no Kannada name is known. */
  kn: string;
}

export interface Place {
  name: Label;
  /** District and state, or the country. */
  within: Label[];
  /** Nearest town, which tells villages with the same name apart. */
  near?: { town: Label; km: number };
  lat: number;
  lon: number;
  zone: string;
}

export interface Found {
  places: Place[];
  /** Whether there were more than the limit. */
  more: boolean;
}

export type Search = (query: string, limit: number) => Found;

// ---------------------------------------------------------------- matching

/** Names of all places in one string, "|" before and after each, and where each begins. */
interface Column {
  text: string;
  starts: number[];
}

const isEdge = (c: string) => c === '|' || c === ',';

function column(joined: string): Column {
  const text = `|${joined}|`;
  const starts: number[] = [];
  for (let at = 0; at < text.length - 1; at = text.indexOf('|', at + 1)) starts.push(at);
  return { text, starts };
}

/** Ranks for a match with a whole spelling, with the start of one, and inside one. Smaller is better. */
type Ranks = [whole: number, start: number, inside: number];

function look({ text, starts }: Column, letters: string, [whole, start, inside]: Ranks, best: Map<number, number>): void {
  if (!letters) return;
  let row = 0;
  for (let at = text.indexOf(letters); at >= 0; at = text.indexOf(letters, at + 1)) {
    while (starts[row + 1] < at) row++;
    const rank = !isEdge(text[at - 1]) ? inside : isEdge(text[at + letters.length]) ? whole : start;
    if (rank < (best.get(row) ?? Infinity)) best.set(row, rank);
  }
}

const tidyKannada = (s: string) => s.normalize('NFC').replace(/[^\u0c80-\u0cff|]/g, '');

function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}

const initials = (s: string) => s.split(' ').map((word) => word[0]).join('').toLowerCase();

function fits(label: Label, part: string): boolean {
  if (hasKannada(part)) {
    return tidyKannada(label.kn).startsWith(tidyKannada(part)) || soundKey(label.en).startsWith(soundKey(kannadaToLatin(part)));
  }
  return plain(label.en).includes(plain(part)) || soundKey(label.en).includes(soundKey(part)) || initials(label.en) === plain(part);
}

interface Source {
  /** Every spelling of each place: commas between spellings, "|" between places. */
  spellings: string;
  kannada: string;
  place: (row: number) => Place;
  /** Orders equally good matches, smallest first. */
  weight: (row: number) => number;
}

function searcher(source: Source): Search {
  const spelled = lazy(() => column(plain(source.spellings)));
  const kannada = lazy(() => column(tidyKannada(source.kannada)));
  const keys = lazy(() => soundKey(source.spellings));
  const sounded = lazy(() => column(keys()));
  const bones = lazy(() => column(skeleton(keys())));

  return (query, limit) => {
    const [typed = '', ...narrow] = query.replace(/\|/g, ' ').split(',').map((s) => s.trim()).filter(Boolean);
    const latin = hasKannada(typed) ? kannadaToLatin(typed) : typed;
    const key = soundKey(latin);
    const best = new Map<number, number>();
    if (hasKannada(typed)) look(kannada(), tidyKannada(typed), [0, 2, 5], best);
    look(spelled(), plain(latin), [0, 2, 5], best);
    // A short key says little, so "Kol" should not put Kullu before Kolar.
    if (key.length >= 3) look(sounded(), key, [key.length >= 5 ? 1 : 3, 3, 6], best);
    if (key.length >= 4) look(bones(), skeleton(key), [4, 4, 7], best);

    const order = [...best]
      .map(([row, rank]) => [rank * 1e6 + source.weight(row), row])
      .sort((a, b) => a[0] - b[0]);
    const places: Place[] = [];
    for (const [, row] of order) {
      const place = source.place(row);
      const around = place.near ? [...place.within, place.near.town] : place.within;
      if (!narrow.every((part) => around.some((label) => fits(label, part)))) continue;
      if (places.length === limit) return { places, more: true };
      places.push(place);
    }
    return { places, more: false };
  };
}

// ---------------------------------------------------------------- the three files

const degrees = (thousandths: number) => thousandths / 1000;

function kilometres(latA: number, lonA: number, latB: number, lonB: number): number {
  const rad = Math.PI / 180;
  return 6371 * rad * Math.hypot(latB - latA, (lonB - lonA) * Math.cos(((latA + latB) / 2) * rad));
}

/** District and state of a row in TownFile.districts. */
function areaOf(file: TownFile, district: number): Label[] {
  const [state, en, kn] = file.districts[district];
  const [, stateEn, stateKn] = file.states[state];
  return [...(en ? [{ en, kn }] : []), { en: stateEn, kn: stateKn }];
}

export function townSearch(file: TownFile): Search {
  const names = file.names.split('|');
  const kannada = file.kannada.split('|');
  const aliases = file.aliases.split('|');
  const home = file.states.findIndex(([code]) => code === HOME_STATE);
  return searcher({
    spellings: names.map((n, i) => [n, aliases[i], kannadaToLatin(kannada[i])].filter(Boolean).join(',')).join('|'),
    kannada: file.kannada,
    place: (i) => ({
      name: { en: names[i], kn: kannada[i] }, within: areaOf(file, file.district[i]),
      lat: degrees(file.lat[i]), lon: degrees(file.lon[i]), zone: INDIA_ZONE,
    }),
    // Largest first, with Karnataka's towns moved well up.
    weight: (i) => (file.districts[file.district[i]][0] === home ? i / 8 : i),
  });
}

export function villageSearch(file: VillageFile, towns: TownFile): Search {
  const names = file.names.split('|');
  const district: number[] = [];
  for (const [d, count] of file.blocks) for (let i = 0; i < count; i++) district.push(d);
  const state = towns.districts[district[0]][0];
  const townNames = towns.names.split('|');
  const townKannada = towns.kannada.split('|');
  const inState = townNames.map((_, i) => i).filter((i) => towns.districts[towns.district[i]][0] === state);

  const nearest = (lat: number, lon: number): Place['near'] => {
    let near = -1;
    let km = Infinity;
    for (const i of inState) {
      const d = kilometres(lat, lon, degrees(towns.lat[i]), degrees(towns.lon[i]));
      if (d < km) [near, km] = [i, d];
    }
    return near < 0 ? undefined : { town: { en: townNames[near], kn: townKannada[near] }, km: Math.max(1, Math.round(km)) };
  };
  return searcher({
    spellings: file.names,
    kannada: names.map((_, i) => file.kannada[i] ?? '').join('|'),
    place: (i) => {
      const [lat, lon] = [degrees(file.lat[i]), degrees(file.lon[i])];
      return {
        name: { en: names[i], kn: file.kannada[i] ?? '' }, within: areaOf(towns, district[i]),
        near: nearest(lat, lon), lat, lon, zone: INDIA_ZONE,
      };
    },
    weight: (i) => i,
  });
}

export function worldSearch(file: WorldFile): Search {
  const names = file.names.split('|');
  const [en, kn] = ['en', 'kn'].map((lang) => new Intl.DisplayNames([lang, 'en'], { type: 'region' }));
  const countries = file.countries.map((code) => ({ en: en.of(code) ?? code, kn: kn.of(code) ?? '' }));
  return searcher({
    spellings: file.names,
    kannada: names.map(() => '').join('|'),
    place: (i) => ({
      name: { en: names[i], kn: '' }, within: [countries[file.country[i]]],
      lat: degrees(file.lat[i]), lon: degrees(file.lon[i]), zone: file.zones[file.zone[i]],
    }),
    weight: (i) => i,
  });
}
