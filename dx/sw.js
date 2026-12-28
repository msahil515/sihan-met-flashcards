/* ICD-11 Diagnosis: everything is saved at install, so it opens with no internet. Shows the saved copy, and a new
   version replaces it whole (build.py stamps the name). Only touches its own "icddx-d8bff616" caches. */
var CACHE = "icddx-d8bff616";
var FILES = ["index.html", "style.css", "terms.js", "questions.js", "symptoms.js", "rules.js", "meds.js", "source.js", "app.js", "manifest.webmanifest", "fonts/inter-var.woff2", "icons/icon-192.png", "icons/icon-512.png"];
var BASE = new URL("./", self.location).href;
self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(BASE + f, { cache: "reload" }); })); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { if (k.indexOf("icddx-d8bff616") === 0 && k !== CACHE) return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || e.request.url.indexOf(BASE) !== 0) return;
  var u = e.request.url.split(/[?#]/)[0]; if (u === BASE) u = BASE + "index.html";
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(u); }).then(function (hit) { return hit || fetch(e.request); }));
});
