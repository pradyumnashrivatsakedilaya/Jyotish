/**
 * Builds the reference data the engine is tested against:
 *   tests/golden/swiss.json     500 charts from Swiss Ephemeris 3 (Lahiri)
 *   tests/golden/horizons.json  10 dates × 7 bodies from NASA JPL Horizons
 *
 * Swiss Ephemeris is AGPL. It is unpacked into a temporary folder, used here to
 * print numbers, and deleted. It is never a dependency of the app.
 *
 *   npm run data:golden
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SWISS_PACKAGE = 'swe3wasm@3.2.0';
const out = (name: string) => new URL(`../tests/golden/${name}`, import.meta.url);

/** Small seeded generator, so the same charts come out every time. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (x: number, digits: number) => Number(x.toFixed(digits));
const julianDay = (ms: number) => ms / 86_400_000 + 2440587.5;

async function swissCharts() {
  const dir = mkdtempSync(join(tmpdir(), 'swiss-'));
  try {
    execFileSync('npm', ['pack', SWISS_PACKAGE, '--silent', '--pack-destination', dir]);
    execFileSync('tar', ['-xzf', join(dir, 'swe3wasm-3.2.0.tgz'), '-C', dir]);
    const { default: init } = await import(pathToFileURL(join(dir, 'package', 'swe3wasm.mjs')).href);
    const swe = await init();
    const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SIDEREAL;
    const bodies = [
      swe.SE_SUN, swe.SE_MOON, swe.SE_MARS, swe.SE_MERCURY, swe.SE_JUPITER, swe.SE_VENUS,
      swe.SE_SATURN, swe.SE_MEAN_NODE, swe.SE_TRUE_NODE,
    ];
    const rand = random(108);
    const from = Date.UTC(1930, 0, 1);
    const to = Date.UTC(2027, 0, 1);
    swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
    const charts: number[][] = [];
    for (let i = 0; i < 500; i++) {
      const ms = Math.round((from + rand() * (to - from)) / 60_000) * 60_000;
      const inIndia = i < 420;
      const lat = round(inIndia ? 8 + rand() * 27 : -50 + rand() * 110, 4);
      const lon = round(inIndia ? 68 + rand() * 29 : -180 + rand() * 360, 4);
      const jd = julianDay(ms);
      const row = [ms, lat, lon];
      for (const body of bodies) {
        const { retflag, xx, serr } = swe.calc_ut(jd, body, flags);
        if (retflag === swe.ERR) throw new Error(serr);
        row.push(round(xx[0], 6));
      }
      row.push(round(swe.houses_ex2(jd, swe.SEFLG_SIDEREAL, lat, lon, 'P').ascmc[swe.SE_ASC], 6));
      charts.push(row);
    }
    const ayanamsa: (string | number)[][] = [];
    for (const [id, mode] of [
      ['lahiri', swe.SE_SIDM_LAHIRI], ['raman', swe.SE_SIDM_RAMAN], ['kp', swe.SE_SIDM_KRISHNAMURTI],
    ] as const) {
      swe.set_sid_mode(mode, 0, 0);
      for (const year of [1900, 1950, 1990, 2000, 2026, 2100]) {
        const ms = Date.UTC(year, 0, 1);
        const { daya } = swe.get_ayanamsa_ex_ut(julianDay(ms), swe.SEFLG_NONUT);
        ayanamsa.push([id, ms, round(daya, 7)]);
      }
    }
    return {
      source: `Swiss Ephemeris ${swe.version()} (${SWISS_PACKAGE}), Lahiri, geocentric apparent`,
      columns: [
        'utcMs', 'lat', 'lon', 'ravi', 'chandra', 'kuja', 'budha', 'guru', 'shukra', 'shani',
        'meanNode', 'trueNode', 'lagna',
      ],
      charts,
      ayanamsa,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function horizonsPositions() {
  const dates = [
    '1935-06-10T04:00Z', '1947-08-14T18:30Z', '1956-11-01T06:15Z', '1965-03-22T21:40Z',
    '1970-01-15T02:30Z', '1982-09-17T11:05Z', '1991-12-31T23:20Z', '1999-05-05T14:50Z',
    '2008-02-29T08:35Z', '2021-10-10T00:10Z',
  ].map((d) => Date.parse(d));
  const bodies = {
    ravi: '10', chandra: '301', kuja: '499', budha: '199', guru: '599', shukra: '299', shani: '699',
  };
  const rows: (string | number)[][] = [];
  for (const [graha, command] of Object.entries(bodies)) {
    const query = new URLSearchParams({
      format: 'json', COMMAND: `'${command}'`, OBJ_DATA: "'NO'", MAKE_EPHEM: "'YES'",
      EPHEM_TYPE: "'OBSERVER'", CENTER: "'500@399'", TLIST_TYPE: "'JD'", TIME_TYPE: "'UT'",
      TLIST: dates.map((ms) => `'${julianDay(ms).toFixed(9)}'`).join(' '),
      QUANTITIES: "'31'", CSV_FORMAT: "'YES'", EXTRA_PREC: "'YES'",
    });
    const res = await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${query}`);
    const { result } = (await res.json()) as { result: string };
    const body = result.split('$$SOE')[1]?.split('$$EOE')[0];
    if (!body) throw new Error(`Horizons gave no table for ${graha}: ${result.slice(0, 400)}`);
    const lines = body.trim().split('\n');
    if (lines.length !== dates.length) throw new Error(`Horizons: ${lines.length} rows for ${graha}`);
    lines.forEach((line, i) => rows.push([graha, dates[i], Number(line.split(',')[3])]));
  }
  return {
    source: 'NASA JPL Horizons, DE441, geocentric apparent, observer ecliptic longitude of date',
    columns: ['graha', 'utcMs', 'tropicalLongitude'],
    rows,
  };
}

const json = (o: object) =>
  JSON.stringify(o, null, 1).replace(/\[\n\s+([^[\]{}]*?)\n\s+\]/g, (_, s: string) => `[${s.replace(/\n\s+/g, ' ')}]`);

const [swiss, horizons] = await Promise.all([swissCharts(), horizonsPositions()]);
writeFileSync(out('swiss.json'), `${json(swiss)}\n`);
writeFileSync(out('horizons.json'), `${json(horizons)}\n`);
console.log(`${swiss.source}: ${swiss.charts.length} charts`);
console.log(`${horizons.source}: ${horizons.rows.length} positions`);
