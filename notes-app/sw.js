/* Library — service worker. Own cache, scoped to /notes-app/.
   Precaches the shell + every chapter page + every drawn cover so the whole library works offline.
   CACHE name is stamped by build_notes_app.py on each build so updates self-apply. */
var CACHE = "library-7da3008206s";
var BASE = "/sihan-met-flashcards/notes-app/";
var SHELL = [
  BASE,
  BASE + "index.html",
  BASE + "app.css",
  BASE + "look.css",
  BASE + "app.js",
  BASE + "marks.js",
  BASE + "flip.js",
  BASE + "book-skin.js",
  BASE + "reader.css",
  BASE + "fonts/inter-var.woff2",
  BASE + "fonts/cabin-normal-latin-ext.woff2",
  BASE + "fonts/cabin-normal-latin.woff2",
  BASE + "fonts/literata-italic-greek.woff2",
  BASE + "fonts/literata-italic-latin-ext.woff2",
  BASE + "fonts/literata-italic-latin.woff2",
  BASE + "fonts/literata-normal-greek.woff2",
  BASE + "fonts/literata-normal-latin-ext.woff2",
  BASE + "fonts/literata-normal-latin.woff2",
  BASE + "book.css",
  BASE + "manifest.json",
  BASE + "manifest.webmanifest",
  BASE + "search-index.json",
  "/sihan-met-flashcards/notes-style.css",
  "/sihan-met-flashcards/notes/term-popover.css",
  "/sihan-met-flashcards/notes/term-popover.js",
  "/sihan-met-flashcards/notes/term-glossary.js",
  "/sihan-met-flashcards/force-sync.js",
  "/sihan-met-flashcards/course/drive-sync.js"
];

// "Save everything offline" in the M.Clin.Psy app fills this cache before the worker installs, so only add what isn't there
function addMissing(cache, urls) {
  return cache.keys().then(function (ks) {
    var have = ks.map(function (r) { return new URL(r.url).pathname; });
    // no-cache: ask the server, or an update can save the browser's 10-minute-old copy and keep it for good
    return cache.addAll(urls.filter(function (u) { return have.indexOf(u) < 0; })
      .map(function (u) { return new Request(u, { cache: "no-cache" }); }));
  });
}

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return addMissing(cache, SHELL).catch(function () {}).then(function () {
        // pull the chapter list and cache every reader page
        return fetch(BASE + "manifest.json", { cache: "no-cache" })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var urls = [], covers = [];
            (d.shelves || []).forEach(function (sh) {
              (sh.chapters || []).forEach(function (c) {
                urls.push(BASE + "content/" + c.slug + ".html");
                covers.push(BASE + "covers/" + c.slug + ".webp");
              });
            });
            // the drawn covers one by one, so a missing one can't stop the rest (or the pages) being saved
            return Promise.all([addMissing(cache, urls).catch(function () {})].concat(
              covers.map(function (u) { return addMissing(cache, [u]).catch(function () {}); })));
          })
          .catch(function () {});
      });
    })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        // drop both the old "notes for exam" caches and superseded library ones
        if (k !== CACHE && (k.indexOf("notes-for-exam-") === 0 || k.indexOf("textbook-library-") === 0 || k.indexOf("library-") === 0)) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  // cache-first, fall back to network and warm the cache. Look only in this app's
  // own cache: every app on msahil515.github.io shares one CacheStorage, and a bare
  // caches.match() returned the prep site's older copy of the icon (old icon after reinstall).
  e.respondWith(
    caches.open(CACHE).then(function (c) { return c.match(req); }).then(function (hit) {
      // the diagrams "Save everything offline" saved: their own cache, so a new version of Notes doesn't drop them
      return hit || caches.open("offline-extra").then(function (c) { return c.match(req); });
    }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
