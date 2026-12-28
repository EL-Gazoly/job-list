// Offline support for the installed app. The board page is network-first (cache only when offline),
// hashed build assets are cache-first. /api is never cached: it holds code-protected data.
const CACHE = "jobhunt-v1";
const MAX = 80; // old deploys leave old hashed files behind; drop the oldest

async function save(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX)).map((k) => cache.delete(k)));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const page = await fetch("/");
    if (page.ok) {
      const assets = [...new Set((await page.clone().text()).match(/\/_next\/static\/[^"'\\ )]+/g) || [])];
      const cache = await caches.open(CACHE);
      await cache.put("/", page);
      await Promise.all(assets.map((a) => cache.add(a).catch(() => {})));
    }
    await self.skipWaiting();
  })().catch(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  const keep = (response) => { if (response.ok) event.waitUntil(save(request, response.clone())); return response; };

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(keep).catch(async () => (await caches.match(request)) || (await caches.match("/")) || Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then(keep)));
  }
});
