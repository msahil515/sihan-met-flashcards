/* M.Clin.Psy app service worker. Own cache, scoped to /course/.
   DIMHANS has no internet (Sihan, 12 Dec), so the app loads from the phone first: every file it needs is saved at
   install, each open shows the saved copy straight away, and a fresh copy is fetched in the background for next time.
   Every app on msahil515.github.io shares one CacheStorage, so this only ever reads and deletes its own "mclinpsy-" caches. */
var CACHE = "mclinpsy-v77";
importScripts("covers.js");   // COVERS: the topic covers
var BASE = new URL("./", self.location).pathname;
var SHELL = ["", "index.html", "style.css", "main.js", "marks.js", "drive-sync.js", "brain.js", "offline.js", "allsearch.js", "data.js", "hx.js", "covers.js", "logbook.js", "calendar.js", "geno.js",
  "manifest.webmanifest", "fonts/inter-var.woff2", "fonts/cabin-normal-latin.woff2", "fonts/literata-normal-latin.woff2", "icons/icon-192.png"].concat(self.COVERS.map(function (k) { return "covers/" + k + ".webp"; })).map(function (p) { return BASE + p; });

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: "reload" }); }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k.indexOf("mclinpsy-") === 0 && k !== CACHE) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).pathname.indexOf(BASE) !== 0) return;
  var net = fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      return caches.open(CACHE).then(function (c) { return c.put(req, copy); }).then(function () { return res; });
    }
    return res;
  });
  e.waitUntil(net.then(function () {}, function () {}));
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || net.catch(function () { return c.match(BASE + "index.html"); });
    });
  }));
});

/* the page asks "ready?": yes only if every file above is in the cache */
self.addEventListener("message", function (e) {
  if (e.data !== "ready?" || !e.ports[0]) return;
  caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.match(u); }));
  }).then(function (hits) { e.ports[0].postMessage({ ready: hits.every(Boolean) }); });
});
