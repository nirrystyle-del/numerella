/* Numerella service worker: the app shell is cached so the web version opens at once and today's day works offline.
   API calls always go to the network. Pictures are cached as they are seen. The version is stamped by build_release.py. */
const V = "202612281521";
const SHELL = `numerella-shell-${V}`, ART = "numerella-art";
const SHELL_FILES = ["./", "./index.html", "./css/app.css", "./content.js", "./manifest.json",
  "./js/main.js", "./js/config.js", "./js/state.js", "./js/util.js", "./js/numerology.js", "./js/texts.js", "./js/components.js",
  "./js/render.js", "./js/bind.js", "./js/actions.js", "./js/api.js", "./js/telegram.js", "./js/art.js", "./js/intro.js", "./js/vzkaz.js",
  "./js/views/start.js", "./js/views/dnes.js", "./js/views/obdobi.js", "./js/views/karty.js", "./js/views/matice.js", "./js/views/ja.js",
  "./js/views/kolo.js", "./js/views/anketa.js", "./js/views/cesta.js", "./js/views/blizci.js", "./js/views/vzkazy.js", "./js/views/login.js",
  "./numerella/avatar.jpg", "./icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES).catch(() => null)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("numerella-shell-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                 // fonts, Stripe, Telegram: untouched
  if (url.pathname.includes("/api/")) return;                 // always live
  if (/\/(art|cards|symbols|share)\//.test(url.pathname)) {   // pictures: cache first, filled as seen
    e.respondWith(caches.open(ART).then(async c => { const hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }));
    return;
  }
  // shell: network first (fresh after a deploy), cache when offline
  e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(SHELL).then(c => c.put(req, r.clone())); return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match("./index.html"))));
});
