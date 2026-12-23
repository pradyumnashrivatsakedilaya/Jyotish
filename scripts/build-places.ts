/**
 * Builds the offline place files from GeoNames (CC BY 4.0), with Kannada names from
 * Wikidata (CC0) and the corrections in places-fixes.json.
 *
 *   npm run data:places              uses .cache/, downloading what is missing
 *   npm run data:places -- --fresh   downloads everything again
 *
 * Stops with an error if a correction no longer matches or a district has no town.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { constants, brotliCompressSync, inflateRawSync } from 'node:zlib';
import { plain, soundKey } from '../src/places/phonetic.ts';
import type { TownFile, VillageFile, WorldFile } from '../src/places/types.ts';

const root = new URL('../', import.meta.url);
const cache = new URL('.cache/geonames/', root);
const output = new URL('src/places/generated/', root);
const fresh = process.argv.includes('--fresh');
mkdirSync(cache, { recursive: true });
mkdirSync(new URL('villages/', output), { recursive: true });

// ---------------------------------------------------------------- reading

const SOURCE = 'https://download.geonames.org/export/dump/';

async function download(name: string, path = name): Promise<Buffer> {
  const file = new URL(name, cache);
  if (fresh || !existsSync(file)) {
    const res = await fetch(SOURCE + path);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file);
}

/** Reads one file out of a zip archive. */
function unzip(zip: Buffer, wanted: string): string {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error(`${wanted}: not a zip archive`);
  let at = zip.readUInt32LE(end + 16);
  for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
    const nameLength = zip.readUInt16LE(at + 28);
    if (zip.toString('utf8', at + 46, at + 46 + nameLength) === wanted) {
      const local = zip.readUInt32LE(at + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      return inflateRawSync(zip.subarray(start, start + zip.readUInt32LE(at + 20))).toString('utf8');
    }
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error(`${wanted}: not in the archive`);
}

const rowsOf = (text: string): string[][] => text.trimEnd().split('\n').map((line) => line.split('\t'));

const [indiaZip, namesZip, worldZip, admin2Text] = await Promise.all([
  download('IN.zip'), download('alternatenames-IN.zip', 'alternatenames/IN.zip'), download('cities15000.zip'),
  download('admin2Codes.txt').then(String),
]);

interface Fixes {
  drop: Record<string, string>;
  move: Record<string, { lat: number; lon: number; district?: string; name?: string; why: string }>;
  district: Record<string, [string, string]>;
  promote: Record<string, string>;
  add: { name: string; kannada?: string; aliases?: string[]; lat: number; lon: number; district: string; why: string }[];
  names: Record<string, Record<string, [string, string]>>;
  aliases: Record<string, Record<string, string[]>>;
  stateNames: Record<string, [string, string]>;
  districtNames: Record<string, [string, string]>;
}
const fixes: Fixes = JSON.parse(readFileSync(new URL('places-fixes.json', import.meta.url), 'utf8'));

// ---------------------------------------------------------------- places of India

interface Place {
  id: string;
  name: string;
  kannada: string;
  aliases: string[];
  lat: number;
  lon: number;
  /** "state.district" in GeoNames codes. */
  district: string;
  population: number;
  town: boolean;
}

const asciiName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[|,]/g, ' ').trim();
const SEATS = new Set(['PPLC', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4']);
const GONE = new Set(['PPLH', 'PPLQ', 'PPLW', 'PPLCH']); // historical, abandoned, destroyed

const districtName = new Map<string, string>();
for (const [code, , ascii] of rowsOf(admin2Text)) {
  if (!code.startsWith('IN.')) continue;
  const name = asciiName(ascii).replace(/^District /, '').replace(/ (District|Division)$/i, '').replace(/\s+/g, ' ');
  districtName.set(code.slice(3), name);
}
for (const [code, [name]] of Object.entries(fixes.districtNames)) {
  if (!districtName.has(code)) throw new Error(`districtNames: no district ${code}`);
  districtName.set(code, name);
}

const problems: string[] = [];
const report: Record<string, string[]> = { neighbours: [], merged: [], promoted: [] };

let places: Place[] = [];
for (const r of rowsOf(unzip(indiaZip, 'IN.txt'))) {
  if (r[6] !== 'P' || GONE.has(r[7])) continue;
  // No state: these lie just across the border, in Pakistan, Nepal or Bangladesh.
  if (r[10] === '00' || r[10] === '') continue;
  places.push({
    id: r[0], name: asciiName(r[2] || r[1]), kannada: '', aliases: [],
    lat: Number(r[4]), lon: Number(r[5]), district: `${r[10]}.${r[11]}`,
    population: Number(r[14]), town: Number(r[14]) > 0 || SEATS.has(r[7]),
  });
}
const byId = new Map(places.map((p) => [p.id, p]));
// Alternate names, only those in English or without a language; the rest are foreign transliterations.
for (const [, id, language, name] of rowsOf(unzip(namesZip, 'IN.txt'))) {
  if (language === 'en' || language === '') byId.get(id)?.aliases.push(name);
}
const need = (id: string, where: string): Place => {
  const p = byId.get(id);
  if (!p) throw new Error(`${where}: GeoNames has no place ${id} any more`);
  return p;
};

for (const [id, why] of Object.entries(fixes.drop)) need(id, `drop (${why})`);
places = places.filter((p) => !(p.id in fixes.drop));
for (const [id, m] of Object.entries(fixes.move)) {
  const p = need(id, 'move');
  Object.assign(p, { lat: m.lat, lon: m.lon, district: m.district ?? p.district, name: m.name ?? p.name });
}
for (const [id, [code]] of Object.entries(fixes.district)) need(id, 'district').district = code;
for (const [id, label] of Object.entries(fixes.promote)) {
  const p = need(id, 'promote');
  if (p.town) problems.push(`promote: ${label} (${id}) is already a town, remove the entry`);
  p.town = true;
}
for (const a of fixes.add) {
  places.push({
    id: `added:${a.name}`, name: a.name, kannada: a.kannada ?? '', aliases: a.aliases ?? [],
    lat: a.lat, lon: a.lon, district: a.district, population: 0, town: true,
  });
}

// ---------------------------------------------------------------- districts

const kilometres = (a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>) => {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return 6371 * Math.hypot(x, (b.lat - a.lat) * rad);
};

const CELL = 4; // cells per degree
const grid = new Map<string, Place[]>();
for (const p of places) {
  if (!districtName.has(p.district)) continue;
  const key = `${Math.floor(p.lat * CELL)},${Math.floor(p.lon * CELL)}`;
  const list = grid.get(key);
  if (list) list.push(p);
  else grid.set(key, [p]);
}
/** The district most of the nearest places belong to. */
function districtByNeighbours(p: Place): string | undefined {
  const near: Place[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      near.push(...(grid.get(`${Math.floor(p.lat * CELL) + dy},${Math.floor(p.lon * CELL) + dx}`) ?? []));
    }
  }
  const votes = new Map<string, number>();
  for (const q of near.sort((a, b) => kilometres(p, a) - kilometres(p, b)).slice(0, 15)) {
    votes.set(q.district, (votes.get(q.district) ?? 0) + 1);
  }
  return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0];
}
for (const p of places) {
  if (districtName.has(p.district)) continue;
  const found = districtByNeighbours(p);
  if (p.town && found) {
    const state = (code: string) => fixes.stateNames[code.split('.')[0]]?.[0] ?? '?';
    report.neighbours.push(`${p.name}: ${districtName.get(found)}, ${state(found)}`
      + (state(found) === state(p.district) ? '' : ` (GeoNames says ${state(p.district)})`));
  }
  p.district = found ?? `${p.district.split('.')[0]}.`;
}

// A district's namesake is a town even when GeoNames has no population for it.
const isNamesake = (p: Place) => plain(p.name) === plain(districtName.get(p.district) ?? '');
const listed = new Set(places.filter((p) => p.town && isNamesake(p)).map((p) => p.district));
for (const p of places) {
  if (!p.town && isNamesake(p) && !listed.has(p.district)) {
    p.town = true;
    report.promoted.push(`${p.name} (${fixes.stateNames[p.district.split('.')[0]][0]})`);
  }
}

// ---------------------------------------------------------------- names

const kannadaFile = new URL('wikidata-kannada.json', cache);
async function kannadaLabels(ids: string[]): Promise<Record<string, string>> {
  if (!fresh && existsSync(kannadaFile)) return JSON.parse(readFileSync(kannadaFile, 'utf8'));
  const labels: Record<string, string> = {};
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += 1500) batches.push(ids.slice(i, i + 1500));
  const worker = async () => {
    for (let batch = batches.shift(); batch; batch = batches.shift()) {
      const query = `SELECT ?id ?label WHERE { VALUES ?id { ${batch.map((x) => `"${x}"`).join(' ')} }
        ?item wdt:P1566 ?id ; rdfs:label ?label . FILTER(LANG(?label) = "kn") }`;
      const res = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST', body: new URLSearchParams({ query }),
        headers: { accept: 'application/sparql-results+json', 'user-agent': 'offline-gazetteer-build/1.0' },
      });
      if (!res.ok) throw new Error(`Wikidata: HTTP ${res.status}`);
      const { results } = (await res.json()) as { results: { bindings: { id: { value: string }; label: { value: string } }[] } };
      for (const b of results.bindings) labels[b.id.value] = b.label.value;
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  writeFileSync(kannadaFile, JSON.stringify(labels));
  return labels;
}
const labels = await kannadaLabels(places.filter((p) => p.town || p.district.startsWith('19.')).map((p) => p.id));
const KANNADA_ONLY = /^[\u0c80-\u0cff\u200c\u200d .-]+$/;
/** Words that only describe the place: district, grama panchayat, tehsil, beach, island, city. */
const DESCRIPTION = / (ಜಿಲ್ಲೆ|ಗ್ರಾಮ ಪಂಚಾಯತಿ|ತೆಹಸೀಲ್|ತೆಹ್ಸಿಲ್|ಬೀಚ್|ದ್ವೀಪ)$/;
const CITY = / ನಗರ$/;
for (const p of places) {
  let label = (labels[p.id] ?? '').replace(/\(.*?\)/g, '').replace(/,.*$/, '').replace(/ +/g, ' ').trim().replace(DESCRIPTION, '');
  if (!/nagar/i.test(p.name)) label = label.replace(CITY, '');
  if (!p.kannada && KANNADA_ONLY.test(label)) p.kannada = label;
}

const unused = new Set(Object.entries(fixes.names).flatMap(([state, list]) => Object.keys(list).map((old) => `${old} in state ${state}`)));
for (const p of places) {
  const state = p.district.split('.')[0];
  const fix = p.town ? fixes.names[state]?.[p.name] : undefined;
  if (!fix) continue;
  unused.delete(`${p.name} in state ${state}`);
  if (p.name !== fix[0]) p.aliases.unshift(p.name);
  [p.name, p.kannada] = [fix[0], fix[1] || p.kannada];
}
for (const name of unused) problems.push(`names: no town called ${name}`);
const byHand = new Set<string>();
for (const [state, list] of Object.entries(fixes.aliases)) {
  for (const [name, aliases] of Object.entries(list)) {
    const matches = places.filter((p) => p.town && p.district.startsWith(`${state}.`) && p.name === name);
    if (!matches.length) problems.push(`aliases: no town called ${name} in state ${state}`);
    for (const p of matches) p.aliases.unshift(...aliases);
    for (const a of aliases) byHand.add(a);
  }
}

// ---------------------------------------------------------------- towns

const MAX_ALIASES = 4;
/** Other spellings worth keeping: in Latin letters, and more than another way to write the same sounds. */
function usefulAliases(p: Place): string[] {
  const seen = new Set([soundKey(p.name)]);
  const kept: string[] = [];
  for (const raw of p.aliases) {
    const alias = asciiName(raw);
    if (!byHand.has(alias)) {
      const isAirportCode = /^[A-Z]{3,4}$/.test(alias);
      if (isAirportCode || !/^[A-Za-z][A-Za-z .'-]{2,}$/.test(alias) || seen.has(soundKey(alias))) continue;
    }
    seen.add(soundKey(alias));
    kept.push(alias);
    if (kept.length === MAX_ALIASES) break;
  }
  return kept;
}

let towns = places.filter((p) => p.town).sort((a, b) => b.population - a.population || (a.name < b.name ? -1 : 1));
const seenTowns = new Map<string, Place[]>();
towns = towns.filter((p) => {
  const key = `${plain(p.name)}|${p.district}`;
  const same = seenTowns.get(key) ?? [];
  const twin = same.find((q) => kilometres(p, q) < 5);
  if (twin) {
    report.merged.push(`${p.name} (${districtName.get(p.district)})`);
    if (!twin.kannada) twin.kannada = p.kannada;
    return false;
  }
  seenTowns.set(key, [...same, p]);
  return true;
});

const stateCodes = Object.keys(fixes.stateNames).sort((a, b) => (fixes.stateNames[a][0] < fixes.stateNames[b][0] ? -1 : 1));
const districtCodes = [...new Set([...districtName.keys(), ...places.map((p) => p.district)])].sort((a, b) => {
  const [sa, sb] = [stateCodes.indexOf(a.split('.')[0]), stateCodes.indexOf(b.split('.')[0])];
  return sa - sb || ((districtName.get(a) ?? '') < (districtName.get(b) ?? '') ? -1 : 1);
});
const districtIndex = new Map(districtCodes.map((code, i) => [code, i]));

const withTown = new Set(towns.map((p) => p.district));
for (const [code, name] of districtName) {
  if (!withTown.has(code)) problems.push(`district without a town: ${name} (${code})`);
}
for (const code of districtCodes) {
  if (!stateCodes.includes(code.split('.')[0])) problems.push(`unknown state in ${code}`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const thousandths = (x: number) => Math.round(x * 1000);
const townFile: TownFile = {
  states: stateCodes.map((c) => [c, ...fixes.stateNames[c]]),
  districts: districtCodes.map((c) => [
    stateCodes.indexOf(c.split('.')[0]), districtName.get(c) ?? '', fixes.districtNames[c]?.[1] ?? '',
  ]),
  names: towns.map((p) => p.name).join('|'),
  kannada: towns.map((p) => p.kannada).join('|'),
  aliases: towns.map((p) => usefulAliases(p).join(',')).join('|'),
  district: towns.map((p) => districtIndex.get(p.district)!),
  lat: towns.map((p) => thousandths(p.lat)),
  lon: towns.map((p) => thousandths(p.lon)),
};

// ---------------------------------------------------------------- villages

const sizes: [string, number, number][] = [];
const size = (value: object) =>
  brotliCompressSync(JSON.stringify(value), { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }).length;
const write = (name: string, value: object, count: number) => {
  writeFileSync(new URL(name, output), JSON.stringify(value));
  sizes.push([name, count, size(value)]);
};

for (const f of readdirSync(new URL('villages/', output))) rmSync(new URL(`villages/${f}`, output));
write('towns.json', townFile, towns.length);

const villagesByState = new Map<string, Place[]>();
for (const p of places) {
  if (p.town || !/[A-Za-z]{2}/.test(p.name)) continue;
  const state = p.district.split('.')[0];
  const list = villagesByState.get(state);
  if (list) list.push(p);
  else villagesByState.set(state, [p]);
}
let villageCount = 0;
for (const [state, list] of villagesByState) {
  list.sort((a, b) => districtIndex.get(a.district)! - districtIndex.get(b.district)! || (a.name < b.name ? -1 : 1));
  const kept: Place[] = [];
  for (const p of list) {
    const nearTown = (seenTowns.get(`${plain(p.name)}|${p.district}`) ?? []).some((q) => kilometres(p, q) < 3);
    let twin = false;
    for (let i = kept.length - 1; i >= 0 && kept[i].name === p.name && kept[i].district === p.district; i--) {
      if (kilometres(p, kept[i]) < 1.5) twin = true;
    }
    if (!nearTown && !twin) kept.push(p);
  }
  const blocks: [number, number][] = [];
  const kannada: Record<string, string> = {};
  kept.forEach((p, i) => {
    const d = districtIndex.get(p.district)!;
    if (blocks.at(-1)?.[0] === d) blocks.at(-1)![1]++;
    else blocks.push([d, 1]);
    if (p.kannada) kannada[i] = p.kannada;
  });
  const file: VillageFile = {
    blocks, names: kept.map((p) => p.name).join('|'), kannada,
    lat: kept.map((p) => thousandths(p.lat)), lon: kept.map((p) => thousandths(p.lon)),
  };
  write(`villages/${state}.json`, file, kept.length);
  villageCount += kept.length;
}

// ---------------------------------------------------------------- cities outside India

const cities = rowsOf(unzip(worldZip, 'cities15000.txt'))
  .filter((r) => r[8] !== 'IN' && Number(r[14]) >= 100_000 && !GONE.has(r[7]) && r[7] !== 'PPLX')
  .sort((a, b) => Number(b[14]) - Number(a[14]));
const zones = [...new Set(cities.map((r) => r[17]))].sort();
const countries = [...new Set(cities.map((r) => r[8]))].sort();
const worldFile: WorldFile = {
  zones, countries,
  names: cities.map((r) => asciiName(r[2] || r[1])).join('|'),
  country: cities.map((r) => countries.indexOf(r[8])),
  zone: cities.map((r) => zones.indexOf(r[17])),
  lat: cities.map((r) => thousandths(Number(r[4]))),
  lon: cities.map((r) => thousandths(Number(r[5]))),
};
write('world.json', worldFile, cities.length);

// ---------------------------------------------------------------- report

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
const villageSizes = sizes.filter(([n]) => n.startsWith('villages/')).sort((a, b) => b[2] - a[2]);
const stateOf = (file: string) => fixes.stateNames[file.replace(/\D/g, '').padStart(2, '0')][0];
const karnataka = towns.filter((p) => p.district.startsWith('19.'));
const list = (items: string[]) => items.sort().map((x) => `- ${x}`).join('\n');
const markdown = `# Place data

Generated by \`npm run data:places\`. Do not edit; corrections go in \`scripts/places-fixes.json\`.

Places: [GeoNames](https://www.geonames.org/), CC BY 4.0. Kannada names: [Wikidata](https://www.wikidata.org/), CC0.

| File | Places | Compressed |
|---|---|---|
| Towns (loaded first) | ${towns.length} | ${kb(sizes[0][2])} |
| Villages, all states together | ${villageCount} | ${kb(villageSizes.reduce((t, s) => t + s[2], 0))} |
| Villages, largest state (${stateOf(villageSizes[0][0])}) | ${villageSizes[0][1]} | ${kb(villageSizes[0][2])} |
| Villages, Karnataka | ${sizes.find(([n]) => n === 'villages/19.json')![1]} | ${kb(sizes.find(([n]) => n === 'villages/19.json')![2])} |
| Cities outside India | ${cities.length} | ${kb(sizes.at(-1)![2])} |

${karnataka.filter((p) => p.kannada).length} of ${karnataka.length} Karnataka towns have a Kannada name, and ${towns.filter((p) => p.kannada).length} of all towns.
Every one of the ${districtName.size} districts has at least one town.

## Wrong entries dropped

${list(Object.values(fixes.drop))}

## Coordinates corrected

${list(Object.values(fixes.move).map((m) => m.why))}

## District filled in from the nearest places

GeoNames gave these towns no valid district, and sometimes the wrong state.

${list(report.neighbours)}

## District corrected by hand

${list(Object.values(fixes.district).map(([, why]) => why))}

## Listed as towns although GeoNames has no population for them

${[...Object.values(fixes.promote), ...report.promoted].sort().join(', ')}.

## Added

${list(fixes.add.map((a) => `${a.name}: ${a.why}`))}

## Merged

${list(report.merged) || 'None.'}
`;
writeFileSync(new URL('docs/PLACES.md', root), markdown);
console.log(markdown.split('\n## ')[0]);
