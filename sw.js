// Cache only public, same-origin application files. Never store auth or RPC responses.
const prefix = "joliday-shell-";
const cacheName = prefix + "1";
const scope = self.registration.scope;
const root = scope + "index.html";
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll([
        "index.html",
        "config.js",
        "logo.svg",
        "travel.png",
        "manifest.webmanifest",
      ]);
      const html = await (await cache.match(root)).text();
      await cache.addAll(
        [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(
          (m) => m[1],
        ),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cacheName) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(scope)) return;
  const relative = req.url.slice(scope.length).split("#")[0];
  const shell =
    req.mode === "navigate" &&
    ["", "index.html"].includes(relative.split("?")[0]);
  if (
    !shell &&
    !/^(assets\/[^?]+|config\.js|logo\.svg|travel\.png|manifest\.webmanifest)$/.test(
      relative,
    )
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const key = shell ? root : req.url;
      const cached = await cache.match(key);
      if (cached && relative.startsWith("assets/")) return cached;
      try {
        const res = await fetch(req);
        if (res.ok && !relative.includes("?"))
          await cache.put(key, res.clone());
        return res;
      } catch (e) {
        if (cached) return cached;
        throw e;
      }
    })(),
  );
});
