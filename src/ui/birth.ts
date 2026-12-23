/** From what was typed in the form to a birth the engine can use. */
import {
  type LocalTime, INDIA_ZONE, addDays, isIndianWarTime, isRealDate, resolveOffset, toUtcMs,
} from '../engine/time.ts';
import type { Place } from '../places/search.ts';

export interface BirthInput {
  name: string;
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  clock: '' | 'am' | 'pm' | 'h24';
  /** For births after midnight: is the date entered the one before or after midnight? */
  night: '' | 'dateIsRight' | 'dateIsNext';
  where: 'india' | 'abroad' | 'coordinates';
  /** Chosen from the list, for India and abroad. */
  place: Place | null;
  latitude: string;
  longitude: string;
  zone: string;
}

export const EMPTY_INPUT: BirthInput = {
  name: '', day: '', month: '', year: '', hour: '', minute: '', clock: '', night: '',
  where: 'india', place: null, latitude: '', longitude: '', zone: INDIA_ZONE,
};

export interface Birth {
  name: string;
  /** Calendar date and clock time at the place of birth. */
  local: LocalTime;
  /** Minutes east of UTC. */
  offsetMin: number;
  place: Place;
}

export type BirthError =
  | 'date.missing' | 'date.unreal' | 'date.range'
  | 'time.missing' | 'time.unreal' | 'time.clock'
  | 'night.missing'
  | 'place.missing' | 'place.coordinates.missing' | 'place.latitude' | 'place.longitude';
export type BirthField = 'date' | 'time' | 'night' | 'place';
export const fieldOf = (error: BirthError) => error.split('.')[0] as BirthField;

export type ClockNotice = 'warTime' | 'repeated' | 'skipped';

export const FIRST_YEAR = 1900;
/** Beyond this the rising sign is not defined all day long. */
export const MAX_LATITUDE = 66;
/** Families often give a birth before dawn the date of the evening before. */
const DAWN_HOUR = 6;

/** Digits only, Kannada numerals included. */
function whole(text: string): number | null {
  const latin = text.trim().replace(/[\u0ce6-\u0cef]/g, (d) => String(d.charCodeAt(0) - 0x0ce6));
  return /^\d{1,4}$/.test(latin) ? Number(latin) : null;
}

function decimal(text: string, limit: number): number | null {
  const value = /^[+-]?\d{1,3}(\.\d+)?$/.test(text.trim()) ? Number(text) : NaN;
  return Math.abs(value) <= limit ? value : null;
}

function readDate(input: BirthInput): Pick<LocalTime, 'year' | 'month' | 'day'> | BirthError {
  const [year, month, day] = [whole(input.year), whole(input.month), whole(input.day)];
  if (year === null || month === null || day === null) return 'date.missing';
  if (year < FIRST_YEAR) return 'date.range';
  return isRealDate(year, month, day) ? { year, month, day } : 'date.unreal';
}

/** What was chosen. If nothing was, 0 and 13 to 23 can only be 24-hour time, while "07" still needs an answer. */
export function clockOf({ clock, hour }: BirthInput): BirthInput['clock'] {
  const h = whole(hour);
  return clock === '' && h !== null && (h === 0 || h > 12) ? 'h24' : clock;
}

function readTime(input: BirthInput): Pick<LocalTime, 'hour' | 'minute'> | BirthError {
  const [hour, minute] = [whole(input.hour), whole(input.minute)];
  if (hour === null || minute === null) return 'time.missing';
  if (minute > 59 || hour > 23) return 'time.unreal';
  const clock = clockOf(input);
  if (clock === '') return 'time.clock';
  if (clock === 'h24') return { hour, minute };
  if (hour < 1 || hour > 12) return 'time.unreal';
  return { hour: (hour % 12) + (clock === 'pm' ? 12 : 0), minute };
}

function readPlace(input: BirthInput): Place | BirthError {
  if (input.where !== 'coordinates') return input.place ?? 'place.missing';
  if (!input.latitude.trim() || !input.longitude.trim()) return 'place.coordinates.missing';
  const lat = decimal(input.latitude, MAX_LATITUDE);
  const lon = decimal(input.longitude, 180);
  if (lat === null) return 'place.latitude';
  if (lon === null) return 'place.longitude';
  return { name: { en: '', kn: '' }, within: [], lat, lon, zone: input.zone };
}

/** Date and time as typed, before the question about the night is answered. */
export function readClock(input: BirthInput): LocalTime | null {
  const [date, time] = [readDate(input), readTime(input)];
  return typeof date === 'string' || typeof time === 'string' ? null : { ...date, ...time };
}

export const needsNight = (local: LocalTime | null): boolean => local !== null && local.hour < DAWN_HOUR;

export type Reading = { birth: Birth; errors: [] } | { birth: null; errors: BirthError[] };

export function readBirth(input: BirthInput, nowMs = Date.now()): Reading {
  const parts = [readDate(input), readTime(input), readPlace(input)] as const;
  const errors = parts.filter((p) => typeof p === 'string');
  const typed = readClock(input);
  if (needsNight(typed) && input.night === '') errors.push('night.missing');
  if (errors.length || !typed) return { birth: null, errors };

  const local = needsNight(typed) && input.night === 'dateIsNext' ? addDays(typed, 1) : typed;
  const place = parts[2] as Place;
  const { offsetMin } = resolveOffset(local, place.zone);
  if (toUtcMs(local, offsetMin) > nowMs) return { birth: null, errors: ['date.range'] };
  return { birth: { name: input.name.trim(), local, offsetMin, place }, errors: [] };
}

/** Something about the clocks of that day the reader should know. */
export function clockNotice({ local, place }: Birth): ClockNotice | null {
  if (isIndianWarTime(local, place.zone)) return 'warTime';
  const { kind } = resolveOffset(local, place.zone);
  return kind === 'normal' ? null : kind;
}

/** Fills the form from a birth, for example one that came in a link. */
export function toInput({ name, local, place }: Birth): BirthInput {
  const byHand = place.name.en === '';
  return {
    name,
    day: String(local.day), month: String(local.month), year: String(local.year),
    hour: String(local.hour % 12 || 12), minute: String(local.minute).padStart(2, '0'),
    clock: local.hour < 12 ? 'am' : 'pm',
    night: 'dateIsRight',
    where: byHand ? 'coordinates' : place.zone === INDIA_ZONE ? 'india' : 'abroad',
    place: byHand ? null : place,
    latitude: byHand ? String(place.lat) : '', longitude: byHand ? String(place.lon) : '', zone: place.zone,
  };
}
