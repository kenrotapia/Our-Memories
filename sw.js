// Keeps the app files so the app can open without internet. Network first, so GitHub updates win.
const APP = "om-app";
self.addEventListener("install", function() { self.skipWaiting(); });
self.addEventListener("activate", function(e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("fetch", function(e) {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.searchParams.has("ping")) return;
  const ours = url.origin === self.location.origin;
  const library = url.href.indexOf("https://www.gstatic.com/firebasejs/") === 0 ||
    url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!ours && !library) return; // photos and the database are never cached here

  e.respondWith((async function() {
    const cache = await caches.open(APP);
    const key = req.mode === "navigate" ? url.origin + url.pathname : req.url;
    const network = fetch(req.mode === "navigate" ? req.url : req, ours ? { cache: "no-cache" } : {}).then(function(res) {
      if (res.ok || res.type === "opaque") cache.put(key, res.clone());
      return res;
    });
    const slow = new Promise(function(resolve) { setTimeout(resolve, 5000); });
    try {
      const first = await Promise.race([network, slow]);
      if (first && (first.ok || first.type === "opaque")) return first;
    } catch (err) {}
    return (await cache.match(key)) || network;
  })());
});
