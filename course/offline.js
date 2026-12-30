/* "Save everything offline" (Sihan, 25 Dec 2026: "All of it"): one button that saves this app, every Notes book with its
   diagrams, Textbooks with the locked books and their pictures, and Your files. #/tools/offline in main.js shows it.
   The page downloads everything itself and only then registers each app's service worker: Chrome stops a worker's install
   after 5 minutes, which is not enough on slow wifi. Whatever is already saved is skipped, so tapping again carries on.
   Notes and Textbooks read their own versioned cache first, then "offline-extra" (pictures, which stay across updates).
   The Update buttons in Notes, Textbooks and the prep site leave "offline-*" and "psych-notes-img" alone.
   Once a day (Sihan, 27 Dec 2026: "daily update where everything is downloaded offline and saved") the same save runs by
   itself on wifi, once he has tapped the button. GitHub's list of both sites' files has a hash for each one, so a file that
   hasn't changed is kept, or moved into the new version's cache, and only changed files are downloaded. */
window.OFFL = (function () {
  "use strict";
  const ORG = location.origin, APP = ORG + "/sihan-met-flashcards/course/", NOTES = ORG + "/sihan-met-flashcards/notes-app/", BOOKS = ORG + "/sihan-psych-notes/", DX = ORG + "/sihan-met-flashcards/dx/", CASES = ORG + "/sihan-met-flashcards/cases/", MAPS = ORG + "/sihan-met-flashcards/icd-map/", MAPAUD = "icdmap-audio";
  const LISTS = [["sihan-met-flashcards", ORG + "/sihan-met-flashcards/", ""], ["sihan-psych-notes", BOOKS, "docs/"]];
  const FILES = "https://raw.githubusercontent.com/msahil515/sihan-files/main/";
  const EXTRA = "offline-extra", SEARCH = "offline-search", FCACHE = "offline-files", BOOKPICS = "psych-notes-img";
  const ROWS = [["app", "M.Clin.Psy app and Tools"], ["notes", "Notes books, with the diagrams"], ["maps", "ICD-11 maps, with the audio"],
    ["books", "Textbooks, with the locked books and their pictures"], ["files", "Your files"]];
  const st = { busy: false, auto: false, wifi: false, msg: "", needKey: false, rows: {} };
  let checking = null;
  const api = { view, check, save, daily, line, state: st, locked: null, onpaint: null };   // main.js sets locked (the opened list of locked files) and onpaint

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const urls = async name => new Set((await (await caches.open(name)).keys()).map(r => r.url));
  const names = async re => (await caches.keys()).filter(k => re.test(k)).sort();
  // files a page links to that aren't on the site: they can't be saved, so they don't count as missing
  let gone = new Set();
  try { gone = new Set(JSON.parse(localStorage.getItem("offl-gone")) || []); } catch (e) {}

  async function get(u, use) {
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(u, { cache: "no-store" });
        if (r.ok) return await use(r);
        const e = new Error("HTTP " + r.status);
        e.gone = r.status === 404;
        throw e;
      } catch (e) {
        if (e.gone || e.name === "QuotaExceededError" || i === 4 || !navigator.onLine) throw e;
        await sleep(1000 * Math.pow(2, i));
      }
    }
  }
  async function newest(u, name) {   // the live copy, else the saved one
    const c = await caches.open(name);
    try {
      const r = await fetch(u, { cache: "no-store" });
      if (r.ok) { await c.put(u, r.clone()); return r.json(); }
    } catch (e) {}
    const hit = await c.match(u);
    return hit ? hit.json() : null;
  }
  async function missing(items) {
    const have = {};
    for (const n of new Set(items.map(x => x.c))) have[n] = await urls(n);
    return items.filter(x => !have[x.c].has(x.u) && !gone.has(x.u));
  }
  /* what is on the sites now: address -> hash. null if GitHub can't be asked; then only missing files are downloaded */
  let live = null, behind = false;
  async function liveList() {
    try {
      const out = new Map();
      for (const [repo, base, dir] of LISTS) {
        const j = await (await fetch("https://api.github.com/repos/msahil515/" + repo + "/git/trees/main?recursive=1", { cache: "no-store" })).json();
        if (j.truncated) return null;
        for (const f of j.tree) if (f.type === "blob" && f.path.startsWith(dir)) out.set(base + f.path.slice(dir.length), f.sha);
      }
      return out;
    } catch (e) { return null; }
  }
  const liveHash = u => { u = decodeURI(u.split("?")[0]); return live && live.get(u.endsWith("/") ? u + "index.html" : u); };
  async function hash(res) {   // as git does it
    const b = new Uint8Array(await res.arrayBuffer()), h = new TextEncoder().encode("blob " + b.length + "\0"), all = new Uint8Array(h.length + b.length);
    all.set(h); all.set(b, h.length);
    return [...new Uint8Array(await crypto.subtle.digest("SHA-1", all))].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  /* what has to be downloaded: missing or changed. A file an older version already saved is copied over instead */
  async function changed(items) {
    if (!live) return missing(items);
    const known = items.filter(x => liveHash(x.u)), out = await missing(items.filter(x => !liveHash(x.u))), all = await caches.keys();
    for (const x of known) {
      const kind = x.c.match(/^(library-|psych-notes-(?=\d))/), from = [x.c].concat(kind ? all.filter(n => n !== x.c && n.startsWith(kind[0])) : []);
      let ok = false;
      for (const n of from) {
        const hit = await (await caches.open(n)).match(x.u);
        if (!hit || await hash(hit.clone()) !== liveHash(x.u)) continue;
        if (n !== x.c) await (await caches.open(x.c)).put(x.u, hit);
        ok = true; break;
      }
      if (!ok) out.push(x);
    }
    return out;
  }
  async function download(k, items) {
    const left = await changed(items), unit = items.some(x => x.mb) ? " MB" : "";
    const size = l => l.reduce((a, x) => a + (unit ? x.mb : 1), 0);
    const all = size(items);
    let done = all - size(left), stop = null;
    const show = () => row(k, "Saving " + Math.round(done) + " of " + Math.round(all) + unit, all ? done / all : 0);
    show();
    await Promise.all([1, 2, 3, 4].map(async () => {
      while (left.length && !stop) {
        const x = left.shift();
        try {
          const c = await caches.open(x.c);
          await get(x.u, async r => {
            const h = liveHash(x.u), copy = h && r.clone();
            await c.put(x.u, r);
            if (h && await hash(copy) !== h) behind = true;   // the site is still publishing this one: look again in an hour
          });
        } catch (e) {
          if (e.gone) { gone.add(x.u); localStorage.setItem("offl-gone", JSON.stringify([...gone])); }
          else { stop = e; return; }
        }
        done += unit ? x.mb : 1; show();
      }
    }));
    if (stop) throw stop;
  }
  // is this app's own worker there? The prep site's worker covers /course/ and /notes-app/ too, and can be found instead
  const has = async base => ((await navigator.serviceWorker.getRegistration(base)) || {}).scope === base;
  async function worker(base, noUpdate) {
    const reg = await navigator.serviceWorker.register(base + "sw.js", { scope: base });
    if (!noUpdate) await reg.update();
    const w = reg.installing || reg.waiting;
    if (w) await new Promise((ok, no) => {
      const f = () => { if (w.state === "activated") ok(); else if (w.state === "redundant") no(new Error("install failed")); };
      w.addEventListener("statechange", f); f();
    });
    if (!reg.active) throw new Error("not active");
    return reg;
  }

  /* what each app needs */
  function links(text, base, re) {
    const out = [];
    for (const m of text.matchAll(re)) {
      const u = new URL(m[1].replace(/&amp;/g, "&"), base);
      u.hash = "";
      if (u.origin === ORG) out.push(u.href);
    }
    return out;
  }
  const EXT = "[^\"'()\\s<>]+\\.(?:css|js|json|webmanifest|woff2|jpe?g|png|webp|svg|gif)(?:\\?[^\"'()\\s<>]*)?";
  const inHtml = new RegExp("\\b(?:src|href)=\"(" + EXT + ")\"", "gi"), inCss = new RegExp("url\\([\"']?(" + EXT + ")", "gi");
  const isPic = u => /\.(jpe?g|png|webp|svg|gif)(\?|$)/i.test(u);

  async function notesPages(cache) {
    const c = await caches.open(cache), m = await (await c.match(NOTES + "manifest.json")).json();
    const slugs = m.shelves.flatMap(s => s.chapters || []).map(x => x.slug);
    return { html: [NOTES, NOTES + "index.html"].concat(slugs.map(s => NOTES + "content/" + s + ".html")),
      rest: ["search-index.json", "search-full.json", "search-live.json"].concat(slugs.map(s => "covers/" + s + ".webp")).map(p => NOTES + p) };
  }
  // the styles, scripts and pictures the saved pages use, then the fonts those styles use
  async function linked(cache, from, re) {
    const c = await caches.open(cache), out = new Set();
    for (const u of from) {
      const hit = await c.match(u);
      if (hit) links(await hit.text(), u, re).forEach(x => out.add(x));
    }
    return [...out].map(u => ({ u, c: isPic(u) ? EXTRA : cache }));
  }
  const cssOf = items => items.map(x => x.u).filter(u => /\.css(\?|$)/.test(u));

  async function booksItems(j, cache) {
    const at = (l, c) => l.map(p => ({ u: new URL(p, BOOKS).href, c }));
    return at(j.assets, cache).concat(at(j.pics, BOOKPICS), at(j.shared, EXTRA));
  }
  function mapsItems(j) {   // the audio goes where the maps' own Listen button looks for it
    const at = (l, c) => l.map(([p, mb]) => ({ u: new URL(p, MAPS).href, c, mb }));
    return at(j.files, j.cache).concat(at(j.audio, MAPAUD));
  }
  async function filesItems() {
    const idx = await newest(FILES + "index.json", FCACHE);
    if (!idx) return null;
    const locked = await api.locked(idx).catch(() => null);
    st.needKey = !locked;
    const out = idx.free.filter(f => !f.missing).map(f => ({ u: freeURL(f), c: FCACHE, mb: f.size / 1e6 }));
    (locked || []).filter(f => !f.missing).forEach(f => {
      for (let n = 0; n < f.chunks; n++) out.push({ u: FILES + "b/" + f.id + "/" + n, c: FCACHE, mb: f.size / 1e6 / f.chunks });
    });
    return out;
  }
  function freeURL(f) { return new URL(FILES + f.path.split("/").map(encodeURIComponent).join("/")).href; }
  async function drop(cache, items, prefix) {   // copies that newer ones have replaced
    const keep = new Set(items.map(x => x.u)), c = await caches.open(cache);
    for (const u of await urls(cache)) if (u.startsWith(prefix) && !keep.has(u)) await c.delete(u);
  }

  /* the button */
  const SAVE = {
    app: async () => { if (!(await appReady(await worker(APP)))) throw new Error("app not saved"); await worker(DX); await worker(CASES); },
    notes: async () => {
      const cache = (await get(NOTES + "sw.js", r => r.text())).match(/var CACHE = "([^"]+)"/)[1];
      await download("notes", [{ u: NOTES + "manifest.json", c: cache }]);
      const p = await notesPages(cache), own = p.html.concat(p.rest).map(u => ({ u, c: cache }));
      await download("notes", own);
      const more = await linked(cache, p.html, inHtml);
      await download("notes", own.concat(more));
      await download("notes", own.concat(more, await linked(cache, cssOf(more), inCss)));
      row("notes", "Finishing", 1);
      await worker(NOTES);
      await (await caches.open(SEARCH)).delete(NOTES + "search-live.json");   // the search reads the one just saved
    },
    maps: async () => {
      const j = await get(MAPS + "offline.json", r => r.json());
      await (await caches.open(EXTRA)).put(MAPS + "offline.json", new Response(JSON.stringify(j)));
      const items = mapsItems(j);
      await download("maps", items);
      row("maps", "Finishing", 1);
      await worker(MAPS);
      await drop(MAPAUD, items, MAPS + "audio/");
    },
    books: async () => {
      const j = await get(BOOKS + "offline.json", r => r.json());
      await (await caches.open(EXTRA)).put(BOOKS + "offline.json", new Response(JSON.stringify(j)));
      const items = await booksItems(j, j.cache);
      await download("books", items);
      row("books", "Finishing", 1);
      await worker(BOOKS);
      await (await caches.open(SEARCH)).delete(BOOKS);
      await drop(BOOKPICS, items, BOOKS + "lockpics/");
    },
    files: async () => {
      const items = await filesItems();
      if (!items) throw new Error("no list");
      const need = (await missing(items)).reduce((a, x) => a + x.mb, 0), e = await navigator.storage.estimate();
      if ((e.quota - e.usage) / 1e6 < need) { const x = new Error("space"); x.name = "QuotaExceededError"; throw x; }
      await download("files", items);
      if (!st.needKey) await drop(FCACHE, items.concat({ u: FILES + "index.json" }), FILES);
    }
  };
  /* what is saved now; works with no internet too */
  const LEFT = {
    app: async () => ((await appReady(await worker(APP, true))) ? 0 : 1) + ((await has(DX)) ? 0 : 1) + ((await has(CASES)) ? 0 : 1),
    notes: async () => {
      const cache = (await names(/^library-/)).pop();
      if (!cache || !(await has(NOTES))) return -1;
      if (!(await (await caches.open(cache)).match(NOTES + "manifest.json"))) return -1;
      const p = await notesPages(cache), more = await linked(cache, p.html, inHtml);
      return (await missing(p.html.concat(p.rest).map(u => ({ u, c: cache })).concat(more, await linked(cache, cssOf(more), inCss)))).length;
    },
    maps: async () => {
      const j = await newest(MAPS + "offline.json", EXTRA);
      if (!j || !(await has(MAPS))) return -1;
      return (await missing(mapsItems(j))).length;
    },
    books: async () => {
      const cache = (await names(/^psych-notes-\d/)).pop(), j = await newest(BOOKS + "offline.json", EXTRA);
      if (!cache || !j || !(await has(BOOKS))) return -1;
      return (await missing(await booksItems(j, (await caches.has(j.cache)) ? j.cache : cache))).length;
    },
    files: async () => {
      const items = await filesItems();
      if (!items) return -1;
      const n = (await missing(items)).length;
      return n === items.length ? -1 : n;
    }
  };
  function appReady(reg) {
    return new Promise(ok => {
      const ch = new MessageChannel();
      ch.port1.onmessage = e => ok(!!(e.data && e.data.ready));
      reg.active.postMessage("ready?", [ch.port2]);
    });
  }

  async function status(k) {
    let n = -1;
    try { n = await LEFT[k](); } catch (e) {}
    if (n === 0 && k === "files" && st.needKey) row(k, "The unlocked files are saved. The locked ones need the passphrase below", 0);
    else if (n === 0) row(k, "Saved on this device", 1, true);
    else row(k, n < 0 ? "Not saved yet" : n + (n === 1 ? " file" : " files") + " left to save", 0);
    return n === 0 && !(k === "files" && st.needKey);
  }
  function check() {
    if (st.busy) return Promise.resolve();
    if (!checking) checking = (async () => {
      let all = true;
      for (const r of ROWS) { row(r[0], "Checking", 0); all = (await status(r[0])) && all; }
      if (!st.busy) st.msg = all ? DONE : "";
    })().then(() => { checking = null; paint(); });
    return checking;
  }
  const DONE = "Everything is saved. It all opens with no internet.";
  async function save(auto) {
    if (st.busy) return;
    const keep = auto ? "Getting today's update. You can use the app while it runs." : "Keep this screen open until it's done.";
    localStorage.setItem("offl-on", "1");
    st.busy = true; st.auto = !!auto; st.wifi = false; st.msg = keep; paint();
    if (checking) await checking;
    st.msg = keep;
    let lock = null;
    const awake = async () => { try { if (document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen"); } catch (e) {} };
    if (!auto) { awake(); document.addEventListener("visibilitychange", awake); }
    if (navigator.storage.persist) navigator.storage.persist();
    gone.clear(); behind = false; live = await liveList();
    ROWS.forEach(r => row(r[0], "Waiting", 0));
    let all = true, why = "";
    for (const [k] of ROWS) {
      row(k, "Starting", 0);
      try { await SAVE[k](); }
      catch (e) {
        console.warn("offline save", k, e);
        why = e.name === "QuotaExceededError" ? "Not enough space on this device. Free some up, then tap again; it carries on from here."
          : auto ? "Paused: the internet dropped. It carries on by itself." : "Stopped: the internet dropped. Tap again on wifi; it carries on from here.";
      }
      all = (await status(k)) && all;
      if (why) break;
    }
    for (const [k] of ROWS) if (st.rows[k].text === "Waiting") await status(k);
    document.removeEventListener("visibilitychange", awake);
    if (lock) lock.release().catch(() => {});
    st.busy = false; live = null;
    const now = new Date();
    if (all) localStorage.setItem("offl-at", now.getTime());
    // the next one: tomorrow, or sooner if this one was cut short
    const next = why ? now.getTime() + 12e4 : behind ? now.getTime() + 36e5 : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    localStorage.setItem("offl-next", next);
    if (why && auto) setTimeout(daily, 125e3);
    st.msg = all ? DONE : why || (st.needKey ? "Everything except your locked files is saved. Type the passphrase below, then tap again." : "Some files didn't save. Tap again on wifi.");
    paint();
  }

  /* once a day, by itself: only once he has tapped the button, and never on mobile data */
  async function daily() {
    if (st.busy || !navigator.onLine || !("serviceWorker" in navigator) || Date.now() < +localStorage.getItem("offl-next")) return;
    if (!localStorage.getItem("offl-on") && (await urls(FCACHE)).size < 2) return;   // saved before 27 Dec: his files are there
    const net = navigator.connection || {};
    st.wifi = net.type === "cellular" || !!net.saveData;
    if (st.wifi) { paint(); return; }
    await navigator.locks.request("offl-daily", { ifAvailable: true }, l => l && save(true));   // one tab at a time
  }
  addEventListener("load", () => setTimeout(daily, 4000));
  addEventListener("online", daily);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") daily(); });
  /* the line at the foot of Home: [ok, text], or null before the first save */
  function line() {
    const at = +localStorage.getItem("offl-at");
    if (st.busy) {
      const r = ROWS.find(x => st.rows[x[0]] && /^(Starting|Saving|Finishing)/.test(st.rows[x[0]].text));
      return [false, (st.auto ? "Getting today's update" : "Saving everything") + (r ? ": " + r[1].split(",")[0] : "")];
    }
    if (st.wifi) return [!!at, "Today's update is waiting for wifi" + (at ? ". Last updated " + when(at) : "")];
    return at ? [true, "Everything saved, last updated " + when(at)] :
      localStorage.getItem("offl-on") ? [false, "Not everything is saved yet. Tap below to finish"] : null;
  }
  const when = t => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  function row(k, text, part, ok) { st.rows[k] = { text, part, ok }; paint(); }
  function view() {
    return '<button type="button" class="btn" data-offl id="offl-go">Save everything offline</button>' +
      '<p class="offl-msg" id="offl-msg" aria-live="polite"></p><div class="offl-rows">' +
      ROWS.map(r => '<div class="offl-row" id="offl-' + r[0] + '"><i></i><b>' + r[1] + "</b><span></span><em><u></u></em></div>").join("") + "</div>";
  }
  function paint() {
    if (api.onpaint) api.onpaint();
    const b = document.getElementById("offl-go");
    if (!b) return;
    const all = ROWS.every(r => st.rows[r[0]] && st.rows[r[0]].ok);
    b.disabled = st.busy;
    b.textContent = st.busy ? "Saving" : all ? "Check for new things to save" : "Save everything offline";
    document.getElementById("offl-msg").textContent = st.msg + (st.busy || !+localStorage.getItem("offl-at") ? "" : " Last updated " + when(+localStorage.getItem("offl-at")) + ".");
    ROWS.forEach(r => {
      const s = st.rows[r[0]], el = document.getElementById("offl-" + r[0]);
      if (!s) return;
      el.classList.toggle("ok", !!s.ok);
      el.querySelector("span").textContent = s.text;
      el.querySelector("u").style.width = 100 * s.part + "%";
    });
  }
  api.freeURL = freeURL; api.FCACHE = FCACHE; api.saved = () => urls(FCACHE);
  return api;
})();
