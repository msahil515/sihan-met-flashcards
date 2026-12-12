/* M.Clin.Psy app service worker. Own cache, scoped to /course/.
   Network first, so a push shows up the next time he opens the app online;
   the cached copy is the fallback offline. Every app on msahil515.github.io
   shares one CacheStorage, so this only ever reads and deletes its own "mclinpsy-" caches. */
var CACHE = "mclinpsy-v1";
var BASE = "/sihan-met-flashcards/course/";
var SHELL = [BASE, BASE + "index.html", BASE + "app.css", BASE + "app.js", BASE + "data.js",
  BASE + "manifest.webmanifest", BASE + "icons/icon-192.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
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
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (hit) { return hit || c.match(BASE + "index.html"); });
    });
  }));
});
