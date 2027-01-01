// Service worker: makes both games work offline and installable.
// Pages are "network first" (newest version when online, cached copy when offline),
// each page cached under its own address. Fonts and icons are "cache first".
const CACHE = "racing-team-v8"; // bump to drop old caches
const CORE = ["./", "./schuur/", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// "schuur/index.html" and "schuur/" are the same page: store both under the folder address.
const pageKey = url => url.origin + url.pathname.replace(/index\.html$/, "");

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" || url.pathname.endsWith(".html")) {
    const key = pageKey(url);
    e.respondWith(fetch(req)
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return res; })
      .catch(() => caches.match(key).then(hit => hit || caches.match(new URL("./", self.registration.scope).href))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
