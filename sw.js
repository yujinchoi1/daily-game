// sw.js: the service worker. It makes the app work offline.
//
// A service worker is a script the browser keeps running separately from the page.
// Every request the page makes (for a script, a stylesheet, a data file ...) passes
// through it first, so it can answer from a saved copy instead of the network.
//
// How this one works:
//   install:  download every file of the app once and save the copies (the "cache")
//   fetch:    answer each request from the cache; only ask the network for anything else
//   update:   when the app changes, VERSION below changes. The browser notices, installs
//             the new worker, which saves a fresh set of copies and deletes the old set.
//             The page then offers a "Reload" button (see js/pwa.js).
//
// precache-list.js is written by "npm run precache". It defines:
//   VERSION   a short code that changes whenever any file changes
//   PRECACHE  the list of files to save

importScripts('precache-list.js');

const CACHE = `daily-game-${self.VERSION}`;

// install: runs once for each new version.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // { cache: 'reload' } fetches from the server, not from the browser's own short-term
    // store, so a new version never saves an out-of-date copy of a file.
    await cache.addAll(self.PRECACHE.map((path) => new Request(path, { cache: 'reload' })));
    // Take over as soon as the copies are saved, instead of waiting for every tab to close.
    await self.skipWaiting();
  })());
});

// activate: runs when this version takes over. Clear out copies saved by older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith('daily-game-') && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

// fetch: runs for every request the page makes.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;   // not ours: leave it alone

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // ignoreSearch: "index.html?x=1" is still index.html.
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;

    try {
      return await fetch(request);
    } catch (error) {
      // Offline and not in the cache. For a page load, fall back to the app itself.
      if (request.mode === 'navigate') {
        const home = await cache.match('./');
        if (home) return home;
      }
      throw error;
    }
  })());
});
