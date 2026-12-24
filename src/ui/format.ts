/** Numbers, dates and positions as text. */
import type { LocalTime } from '../engine/time.ts';
import type { Words } from '../i18n/en.ts';
import type { Place } from '../places/search.ts';
import type { Result } from '../rules/verdict.ts';
import { inWords } from './lang.tsx';

type Day = Pick<LocalTime, 'year' | 'month' | 'day'>;

/** Bride: Asha */
export const titled = (title: string, name: string): string => (name ? `${title}: ${name}` : title);

/** Points come in halves. */
export const points = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** The overall result in full: Pass, with cautions */
export const resultText = (w: Words, result: Result): string =>
  (result === 'care' ? `${w.verdict.pass}, ${w.verdict.withCare}` : w.verdict[result]);

export const date = (w: Words, { year, month, day }: Day): string => `${day} ${w.months[month - 1]} ${year}`;

export const weekday = (w: Words, { year, month, day }: Day): string =>
  w.weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];

/** 13 August (Sunday) */
export const shortDay = (w: Words, d: Day): string => `${d.day} ${w.months[d.month - 1]} (${weekday(w, d)})`;

export const birthTime = (w: Words, t: LocalTime): string => `${weekday(w, t)}, ${date(w, t)}, ${w.clockText(t.hour, t.minute)}`;

/** Calendar date of an instant on a clock that is `offsetMin` ahead of UTC. */
export function dayOf(ms: number, offsetMin: number): Day {
  const d = new Date(ms + offsetMin * 60_000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** Days from one date to another, as anyone would count them on a calendar. */
export const daysBetween = (a: Day, b: Day): number =>
  Math.abs(Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000;

/** Degrees and minutes, cut off rather than rounded so that 29°59′ never reads as 30°. */
export function degrees(value: number): string {
  const minutes = Math.floor(value * 60);
  return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
}

export const coordinates = (w: Words, { lat, lon }: Pick<Place, 'lat' | 'lon'>): string =>
  `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? w.place.south : w.place.north}, `
  + `${Math.abs(lon).toFixed(2)}° ${lon < 0 ? w.place.west : w.place.east}`;

/** Name, district and state; coordinates when there is no name. */
export const placeName = (w: Words, place: Place): string =>
  place.name.en ? [place.name, ...place.within].map((label) => inWords(w, label)).join(', ') : coordinates(w, place);
