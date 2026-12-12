const CACHE = "luanzin-offline-v1";
const CORE = ["/", "/index.html", ...Array.from({length: 12}, (_, i) => `/part${i}.txt`)];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(url => new Request(url, {cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("luanzin-offline-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const isPage = req.mode === "navigate" && (url.pathname === "/" || url.pathname === "/index.html");
  const isPart = /^\/part(?:[0-9]|1[01])\.txt$/.test(url.pathname);
  if (!isPage && !isPart) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(req);
      if (!response.ok) throw new Error("Arquivo indisponível");
      await cache.put(isPage ? "/" : url.pathname, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(isPage ? "/" : url.pathname);
      if (cached) return cached;
      throw error;
    }
  })());
});