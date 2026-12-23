/**
 * The only file that touches astronomy-engine, so the library can be replaced
 * without changing anything else.
 *
 * Everything returned here is tropical, geocentric and apparent (light time,
 * aberration and nutation included), referred to the true ecliptic of date.
 */
import {
  Body, Ecliptic, GeoMoonState, GeoVector, MakeTime, RotateState, Rotation_EQJ_ECT, SiderealTime,
  e_tilt,
} from 'astronomy-engine';
import { norm360 } from './zodiac.ts';

const BODIES = {
  ravi: Body.Sun,
  chandra: Body.Moon,
  kuja: Body.Mars,
  budha: Body.Mercury,
  guru: Body.Jupiter,
  shukra: Body.Venus,
  shani: Body.Saturn,
} as const;
export type VisibleGraha = keyof typeof BODIES;
export const VISIBLE_GRAHAS = Object.keys(BODIES) as VisibleGraha[];

export interface Sky {
  /** Julian centuries (TT) from J2000. */
  T: number;
  /** Nutation in longitude, degrees. */
  nutation: number;
  /** True obliquity of the ecliptic, degrees. */
  obliquity: number;
  /** Greenwich apparent sidereal time, degrees. */
  sidereal: number;
  longitude: Record<VisibleGraha, number>;
  retrograde: Record<VisibleGraha, boolean>;
  /** Mean ascending node, from the mean equinox of date (no nutation). */
  meanNode: number;
  /** True (osculating) ascending node, from the true equinox of date. */
  trueNode: number;
}

const DEG = Math.PI / 180;
const HALF_DAY_MS = 43_200_000;

const longitudeOf = (body: Body, ms: number): number =>
  Ecliptic(GeoVector(body, MakeTime(new Date(ms)), true)).elon;

function trueNodeLongitude(ms: number): number {
  const time = MakeTime(new Date(ms));
  const s = RotateState(Rotation_EQJ_ECT(time), GeoMoonState(time));
  // The node lies where the Moon's orbital plane cuts the ecliptic: perpendicular to r × v.
  const hx = s.y * s.vz - s.z * s.vy;
  const hy = s.z * s.vx - s.x * s.vz;
  return norm360(Math.atan2(hx, -hy) / DEG);
}

export function skyAt(utcMs: number): Sky {
  const time = MakeTime(new Date(utcMs));
  const T = time.tt / 36525;
  const tilt = e_tilt(time);
  const longitude = {} as Record<VisibleGraha, number>;
  const retrograde = {} as Record<VisibleGraha, boolean>;
  for (const graha of VISIBLE_GRAHAS) {
    const body = BODIES[graha];
    longitude[graha] = longitudeOf(body, utcMs);
    if (graha === 'ravi' || graha === 'chandra') {
      retrograde[graha] = false;
    } else {
      const motion = longitudeOf(body, utcMs + HALF_DAY_MS) - longitudeOf(body, utcMs - HALF_DAY_MS);
      retrograde[graha] = norm360(motion) > 180;
    }
  }
  return {
    T,
    nutation: tilt.dpsi / 3600,
    obliquity: tilt.tobl,
    sidereal: SiderealTime(time) * 15,
    longitude,
    retrograde,
    meanNode: norm360(
      125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T ** 3 / 467441 - T ** 4 / 60616000,
    ),
    trueNode: trueNodeLongitude(utcMs),
  };
}

/** Tropical longitude of the ascendant for a place, in degrees. */
export function ascendant(sky: Sky, lat: number, lon: number): number {
  const ramc = (sky.sidereal + lon) * DEG;
  const e = sky.obliquity * DEG;
  return norm360(
    Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(lat * DEG) * Math.sin(e))) / DEG,
  );
}
