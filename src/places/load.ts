/** Loads the place files when they are first needed and keeps them while the page is open. */
import townsUrl from './generated/towns.json?url';
import worldUrl from './generated/world.json?url';
import { townSearch, villageSearch, worldSearch } from './search.ts';
import type { TownFile, VillageFile, WorldFile } from './types.ts';

const villageUrls = import.meta.glob<string>('./generated/villages/*.json', { query: '?url', import: 'default', eager: true });
const villageUrl = (state: string): string | undefined => villageUrls[`./generated/villages/${state}.json`];

async function read<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const loaded = new Map<string, Promise<unknown>>();
/** Keeps the result, but tries again after a failure such as a lost connection. */
function once<T>(name: string, load: () => Promise<T>): Promise<T> {
  let result = loaded.get(name) as Promise<T> | undefined;
  if (!result) {
    result = load();
    loaded.set(name, result);
    result.catch(() => loaded.delete(name));
  }
  return result;
}

export const loadTowns = () => once('towns', async () => {
  const file = await read<TownFile>(townsUrl);
  return { file, search: townSearch(file) };
});

export const hasVillages = (state: string): boolean => villageUrl(state) !== undefined;

export const loadVillages = (state: string) => once(`villages ${state}`, async () => {
  const [{ file: towns }, file] = await Promise.all([loadTowns(), read<VillageFile>(villageUrl(state)!)]);
  return villageSearch(file, towns);
});

export const loadWorld = () => once('world', async () => worldSearch(await read<WorldFile>(worldUrl)));
