/**
 * Offline support. The app is stored on the first visit and then always opened from
 * storage. A new version is fetched in the background and takes over once every page
 * of the old one is closed, so code and data from two versions never mix.
 * scripts/build-extras.ts fills in the three constants.
 */
const VERSION = '__VERSION__';
/** Everything needed to start, with addresses relative to this file. */
const APP_FILES = ['__APP_FILES__'];
/** Place lists. Only the towns are fetched ahead; villages are kept once someone has used them. */
const PLACE_FILES = ['__PLACE_FILES__'];

const APP = `app-${VERSION}`;
const PLACES = 'places';
const full = (file) => new URL(file, self.registration.scope).href;
const placeUrls = new Set(PLACE_FILES.map(full));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const [app, places] = await Promise.all([caches.open(APP), caches.open(PLACES)]);
    const towns = full(PLACE_FILES.find((file) => file.includes('towns')));
    await Promise.all([
      // Names of built files change with their content. The rest must be asked for afresh.
      app.addAll(APP_FILES.map((file) => new Request(full(file), { cache: file.startsWith('assets/') ? 'default' : 'no-cache' }))),
      places.match(towns).then((kept) => kept ?? places.add(towns)),
    ]);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('app-') && name !== APP).map((name) => caches.delete(name)));
    const places = await caches.open(PLACES);
    const kept = await places.keys();
    await Promise.all(kept.filter((request) => !placeUrls.has(request.url)).map((request) => places.delete(request)));
    await self.clients.claim();
  })());
});

async function answer(request, isPlace) {
  const cache = await caches.open(isPlace ? PLACES : APP);
  const kept = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (kept) return kept;
  const response = await fetch(request);
  if (isPlace && response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { method, url } = event.request;
  if (method === 'GET' && url.startsWith(self.registration.scope)) event.respondWith(answer(event.request, placeUrls.has(url)));
});
