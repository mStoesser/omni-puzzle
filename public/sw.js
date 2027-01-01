// Service worker: the page comes from the network first, with the cache as fallback, so the app works offline after
// the first visit and always gets updates when online. Its built files come from the cache first. Shared puzzles work
// offline too: they live completely in the link.
// Bump VERSION when the caching logic changes; old caches are deleted on activation.
// v2: also caches the chunks loaded with import(); v3: and the hint worker; v4: and after every update of the app (M86)
const VERSION = "v4";
const CACHE = `raetsel-${VERSION}`;
const SHELL = ["./", "./manifest.webmanifest", "./icons/icon.svg", "./icons/icon-192.png"];
// Which files the two newest versions of the app consist of (not a real address, only a place in the cache).
const BUILDS = "./cached-builds.json";

const isAsset = (url) => url.startsWith(new URL("./assets/", self.registration.scope).href);

/**
 * Caches every file of the app version `html` belongs to, so all of it works offline: languages, escape rooms, puzzle
 * types (M86) and the hint worker are only loaded when needed, and by then the device may be offline. Runs on
 * installation and after each page load, because a new version of the app usually leaves this file unchanged.
 */
async function cacheBuild(html) {
  const cache = await caches.open(CACHE);
  // The built index.html references hashed bundles.
  const start = [...new Set([...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], self.registration.scope).href))];
  const known = await cache.match(BUILDS);
  const builds = known ? await known.json() : []; // newest first: lists of addresses
  if (start.length === 0 || (builds[0] && start.every((url) => builds[0].includes(url)))) return;
  // Chunks loaded later with import() are named in the bundles as "./name-hash.js", the worker for hints (M53) as
  // "name-hash.js", the fonts in the styles as url(./name-hash.woff2). Each round fetches the files named in those of the round before.
  const files = new Set(start);
  for (let round = start; round.length > 0; ) {
    const codes = await Promise.all(
      round.map(async (url) => {
        let response = await cache.match(url);
        if (!response) {
          response = await fetch(url);
          if (!response.ok) throw new Error(`${response.status} ${url}`);
          await cache.put(url, response.clone());
        }
        return /\.(js|css)$/.test(url) ? [url, await response.text()] : [url, ""];
      }),
    );
    round = [];
    for (const [from, code] of codes) {
      for (const m of code.matchAll(/["'`(](?:\.\/)?([\w-]+-[\w-]{8}\.(?:js|woff2))["'`)]/g)) {
        const url = new URL(m[1], from).href;
        if (files.has(url)) continue;
        files.add(url);
        round.push(url);
      }
    }
  }
  // Pages still open on the version before keep their files; anything older goes.
  const kept = [[...files], ...builds.slice(0, 1)];
  await cache.put(BUILDS, new Response(JSON.stringify(kept), { headers: { "Content-Type": "application/json" } }));
  for (const request of await cache.keys()) {
    if (isAsset(request.url) && !kept.some((list) => list.includes(request.url))) await cache.delete(request);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL);
      await cacheBuild(await (await cache.match("./")).text());
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Only same-origin GETs: backend requests (Supabase) are never cached, community data must be fresh.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      // Built files never change, their name contains a hash. The server drops those of old versions on every update,
      // so a page still open on one gets its chunks only from here.
      if (isAsset(request.url)) {
        const cached = await caches.match(request.url);
        if (cached) return cached;
      }
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
          if (request.mode === "navigate") {
            const html = response.clone().text();
            event.waitUntil(html.then(cacheBuild).catch((error) => console.warn("caching the app", error))); // tried again next time
          }
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        // Offline navigation (e.g. a share link): the app shell handles every route via the hash.
        if (request.mode === "navigate") {
          const shell = await caches.match("./");
          if (shell) return shell;
        }
        throw error;
      }
    })(),
  );
});
