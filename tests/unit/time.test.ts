import { describe, expect, it } from 'vitest';
import {
  INDIA_ZONE, addDays, isIndianWarTime, isKnownZone, isRealDate, resolveOffset, toUtcMs,
} from '../../src/engine/time.ts';

const at = (year: number, month: number, day: number, hour = 12, minute = 0) => ({ year, month, day, hour, minute });

describe('civil time to UTC', () => {
  it('uses UTC+5:30 for India', () => {
    expect(resolveOffset(at(1995, 8, 14, 6, 45), INDIA_ZONE)).toEqual({ offsetMin: 330, kind: 'normal' });
    expect(new Date(toUtcMs(at(1995, 8, 14, 6, 45), 330)).toISOString()).toBe('1995-08-14T01:15:00.000Z');
  });

  it('knows India\'s war-time clock of 1941–45', () => {
    expect(resolveOffset(at(1941, 9, 15), INDIA_ZONE).offsetMin).toBe(330);
    expect(resolveOffset(at(1941, 12, 1), INDIA_ZONE).offsetMin).toBe(390);
    expect(resolveOffset(at(1942, 7, 1), INDIA_ZONE).offsetMin).toBe(330);
    expect(resolveOffset(at(1943, 6, 1), INDIA_ZONE).offsetMin).toBe(390);
    expect(resolveOffset(at(1946, 1, 1), INDIA_ZONE).offsetMin).toBe(330);
    expect(isIndianWarTime(at(1943, 6, 1), INDIA_ZONE)).toBe(true);
    expect(isIndianWarTime(at(1943, 6, 1), 'Asia/Dubai')).toBe(false);
  });

  it('knows foreign daylight saving', () => {
    expect(resolveOffset(at(1995, 7, 1), 'America/New_York').offsetMin).toBe(-240);
    expect(resolveOffset(at(1995, 1, 1), 'America/New_York').offsetMin).toBe(-300);
    expect(resolveOffset(at(1970, 1, 15), 'Europe/London').offsetMin).toBe(60);
  });

  it('flags clock readings that happened twice or never', () => {
    // New York, 1995: clocks went forward on 2 April at 2:00 and back on 29 October at 2:00.
    expect(resolveOffset(at(1995, 4, 2, 2, 30), 'America/New_York').kind).toBe('skipped');
    expect(resolveOffset(at(1995, 10, 29, 1, 30), 'America/New_York')).toEqual({ offsetMin: -240, kind: 'repeated' });
    expect(resolveOffset(at(1995, 10, 29, 2, 30), 'America/New_York')).toEqual({ offsetMin: -300, kind: 'normal' });
  });

  it('checks dates and zones', () => {
    expect(isRealDate(1996, 2, 29)).toBe(true);
    expect(isRealDate(1995, 2, 29)).toBe(false);
    expect(isRealDate(1995, 13, 1)).toBe(false);
    expect(isKnownZone(INDIA_ZONE)).toBe(true);
    expect(isKnownZone('Not/AZone')).toBe(false);
    expect(addDays(at(1995, 12, 31, 1, 5), 1)).toEqual(at(1996, 1, 1, 1, 5));
  });
});
