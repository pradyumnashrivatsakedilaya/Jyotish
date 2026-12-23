/** A share link carries only the English name and the coordinates of a place. */
import { INDIA_ZONE } from '../engine/time.ts';
import { loadTowns, loadWorld } from './load.ts';
import type { Place } from './search.ts';

/** Finds the Kannada name, district and state again. Returns the place as it is when it is not in the lists. */
export async function identify(place: Place): Promise<Place> {
  if (!place.name.en) return place;
  const search = place.zone === INDIA_ZONE ? (await loadTowns()).search : await loadWorld();
  return search(place.name.en, 20).places.find((p) => p.lat === place.lat && p.lon === place.lon) ?? place;
}
