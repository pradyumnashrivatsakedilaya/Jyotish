/**
 * Civil birth time to UTC, using the time zone database built into the browser.
 * It knows India's war-time clock (UTC+6:30 for parts of 1941–45) and foreign
 * daylight saving, so nothing has to be bundled.
 */

export interface LocalTime {
  year: number;
  /** 1..12 */
  month: number;
  day: number;
  /** 0..23 */
  hour: number;
  minute: number;
}

export const INDIA_ZONE = 'Asia/Kolkata';
export const IST_MINUTES = 330;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string): Intl.DateTimeFormat {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', calendar: 'gregory', numberingSystem: 'latn',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
    });
    formatters.set(zone, f);
  }
  return f;
}

export function isKnownZone(zone: string): boolean {
  try {
    formatterFor(zone);
    return true;
  } catch {
    return false;
  }
}

/** The clock reading as if it were UTC. Useful for date arithmetic. */
export const localAsMs = (t: LocalTime): number =>
  Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);

/** Minutes east of UTC in `zone` at an instant. Can be fractional for old local times. */
export function offsetAt(utcMs: number, zone: string): number {
  const part: Record<string, number> = {};
  for (const p of formatterFor(zone).formatToParts(utcMs)) {
    if (p.type !== 'literal') part[p.type] = Number(p.value);
  }
  const wall = Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second);
  return (wall - Math.floor(utcMs / 1000) * 1000) / 60_000;
}

export interface OffsetResult {
  offsetMin: number;
  /**
   * `repeated`: the clocks were put back and this reading happened twice; the first is used.
   * `skipped`: the clocks were put forward and this reading never happened.
   */
  kind: 'normal' | 'repeated' | 'skipped';
}

const SEARCH_MS = 26 * 3_600_000;

export function resolveOffset(local: LocalTime, zone: string): OffsetResult {
  const wall = localAsMs(local);
  const candidates = new Set(
    [wall - SEARCH_MS, wall, wall + SEARCH_MS].map((ms) => offsetAt(ms, zone)),
  );
  const valid = [...candidates].filter((o) => offsetAt(wall - o * 60_000, zone) === o);
  if (valid.length === 0) return { offsetMin: offsetAt(wall - SEARCH_MS, zone), kind: 'skipped' };
  return {
    offsetMin: Math.max(...valid),
    kind: valid.length > 1 ? 'repeated' : 'normal',
  };
}

export const toUtcMs = (local: LocalTime, offsetMin: number): number =>
  localAsMs(local) - offsetMin * 60_000;

export function isRealDate(year: number, month: number, day: number): boolean {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

export function addDays(t: LocalTime, days: number): LocalTime {
  const d = new Date(localAsMs(t) + days * 86_400_000);
  return { ...t, year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** Clock times in India that ran an hour fast; the exact dates come from a single old source. */
export function isIndianWarTime(local: LocalTime, zone: string): boolean {
  return zone === INDIA_ZONE && resolveOffset(local, zone).offsetMin === 390;
}
