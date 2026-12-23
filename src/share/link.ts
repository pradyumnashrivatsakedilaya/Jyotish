/**
 * Share links. Everything needed to calculate the report again sits after "#", the part
 * of an address that browsers never send to a server:
 *
 *   #v=1&b=1995-08-14T06:45,12.296,76.639,330,Mysuru&g=…&ay=lahiri&nd=mean
 *
 * b, g    bride and groom: local time, latitude, longitude, minutes east of UTC, place,
 *         and the time zone when it is not India's
 * bn, gn  names, only if the sender chose to include them
 */
import { AYANAMSAS } from '../engine/ayanamsa.ts';
import { type ChartOptions, DEFAULT_OPTIONS } from '../engine/chart.ts';
import { INDIA_ZONE, isKnownZone, isRealDate } from '../engine/time.ts';
import { type Birth, FIRST_YEAR, MAX_LATITUDE } from '../ui/birth.ts';

export interface Couple {
  bride: Birth;
  groom: Birth;
  options: ChartOptions;
}

export type LinkError = 'damaged' | 'newer';

const VERSION = 1;
const MAX_TEXT = 60;

/** Escapes a value but keeps the characters that are allowed after "#", so links stay readable. */
const escape = (s: string) => encodeURIComponent(s).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%2F/g, '/');
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, MAX_TEXT);
const two = (n: number) => String(n).padStart(2, '0');
const short = (n: number) => String(Number(n.toFixed(4)));

function encodeBirth({ local: t, offsetMin, place }: Birth): string {
  const parts = [
    `${t.year}-${two(t.month)}-${two(t.day)}T${two(t.hour)}:${two(t.minute)}`,
    short(place.lat), short(place.lon), short(offsetMin), clean(place.name.en.replace(/,\s*/g, ' ')),
  ];
  if (place.zone !== INDIA_ZONE) parts.push(place.zone);
  return parts.join(',');
}

export function encodeLink({ bride, groom, options }: Couple, withNames: boolean): string {
  const values: [string, string][] = [
    ['v', String(VERSION)], ['b', encodeBirth(bride)], ['g', encodeBirth(groom)],
    ['ay', options.ayanamsa], ['nd', options.node],
  ];
  if (withNames && bride.name) values.push(['bn', clean(bride.name)]);
  if (withNames && groom.name) values.push(['gn', clean(groom.name)]);
  return `#${values.map(([key, value]) => `${key}=${escape(value)}`).join('&')}`;
}

function decodeBirth(text: string | undefined, name: string | undefined): Birth | null {
  const parts = (text ?? '').split(',');
  if (parts.length < 5 || parts.length > 6) return null;
  const [when, ...rest] = parts;
  const clock = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(when)?.slice(1).map(Number);
  if (!clock) return null;
  const [year, month, day, hour, minute] = clock;
  if (year < FIRST_YEAR || !isRealDate(year, month, day) || hour > 23 || minute > 59) return null;

  const numbers = rest.slice(0, 3);
  if (!numbers.every((n) => /^-?\d{1,3}(\.\d{1,4})?$/.test(n))) return null;
  const [lat, lon, offsetMin] = numbers.map(Number);
  if (Math.abs(lat) > MAX_LATITUDE || Math.abs(lon) > 180 || Math.abs(offsetMin) > 900) return null;

  const [placeName, zone = INDIA_ZONE] = rest.slice(3);
  if (!isKnownZone(zone)) return null;
  return {
    name: clean(name ?? ''),
    local: { year, month, day, hour, minute },
    offsetMin,
    place: { name: { en: clean(placeName), kn: '' }, within: [], lat, lon, zone },
  };
}

/** The couple in a link, what is wrong with the link, or null when it is not a share link at all. */
export function decodeLink(hash: string): Couple | LinkError | null {
  if (!/^#v=/.test(hash)) return null;
  let values: Record<string, string>;
  try {
    values = Object.fromEntries(
      hash.slice(1).split('&').map((pair) => {
        const at = pair.indexOf('=');
        return [pair.slice(0, at), decodeURIComponent(pair.slice(at + 1))];
      }),
    );
  } catch {
    return 'damaged';
  }
  if (values.v !== String(VERSION)) return /^\d+$/.test(values.v) && Number(values.v) > VERSION ? 'newer' : 'damaged';

  const bride = decodeBirth(values.b, values.bn);
  const groom = decodeBirth(values.g, values.gn);
  const ayanamsa = values.ay === undefined ? DEFAULT_OPTIONS.ayanamsa : AYANAMSAS.find((a) => a === values.ay);
  const node = values.nd === undefined ? DEFAULT_OPTIONS.node : (['mean', 'true'] as const).find((n) => n === values.nd);
  if (!bride || !groom || !ayanamsa || !node) return 'damaged';
  return { bride, groom, options: { ayanamsa, node } };
}
