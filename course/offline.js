/* "Save everything offline" (Sihan, 25 Dec 2026: "All of it"): one button that saves this app, every Notes book with its
   diagrams, Textbooks with the locked books and their pictures, and Your files. #/tools/offline in main.js shows it.
   The page downloads everything itself and only then registers each app's service worker: Chrome stops a worker's install
   after 5 minutes, which is not enough on slow wifi. Whatever is already saved is skipped, so tapping again carries on.
   Notes and Textbooks read their own versioned cache first, then "offline-extra" (pictures, which stay across updates).
   The Update buttons in Notes, Textbooks and the prep site leave "offline-*" and "psych-notes-img" alone. */
window.OFFL = (function () {
  "use strict";
  const ORG = location.origin, APP = ORG + "/sihan-met-flashcards/course/", NOTES = ORG + "/sihan-met-flashcards/notes-app/", BOOKS = ORG + "/sihan-psych-notes/";
  const FILES = "https://raw.githubusercontent.com/msahil515/sihan-files/main/";
  const EXTRA = "offline-extra", FCACHE = "offline-files", BOOKPICS = "psych-notes-img";
  const ROWS = [["app", "M.Clin.Psy app and Tools"], ["notes", "Notes books, with the diagrams"],
    ["books", "Textbooks, with the locked books and their pictures"], ["files", "Your files"]];
  const st = { busy: false, msg: "", needKey: false, rows: {} };
  let checking = null;
  const api = { view, check, save, state: st, locked: null, onpaint: null };   // main.js sets locked (the opened list of locked files) and onpaint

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
  async function download(k, items) {
    const left = await missing(items), unit = items.some(x => x.mb) ? " MB" : "";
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
          await get(x.u, r => c.put(x.u, r));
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
    app: async () => { if (!(await appReady(await worker(APP)))) throw new Error("app not saved"); },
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
    },
    books: async () => {
      const j = await get(BOOKS + "offline.json", r => r.json());
      await (await caches.open(EXTRA)).put(BOOKS + "offline.json", new Response(JSON.stringify(j)));
      const items = await booksItems(j, j.cache);
      await download("books", items);
      row("books", "Finishing", 1);
      await worker(BOOKS);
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
    app: async () => (await appReady(await worker(APP, true))) ? 0 : 1,
    notes: async () => {
      const cache = (await names(/^library-/)).pop();
      if (!cache || !(await has(NOTES))) return -1;
      if (!(await (await caches.open(cache)).match(NOTES + "manifest.json"))) return -1;
      const p = await notesPages(cache), more = await linked(cache, p.html, inHtml);
      return (await missing(p.html.concat(p.rest).map(u => ({ u, c: cache })).concat(more, await linked(cache, cssOf(more), inCss)))).length;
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
  async function save() {
    if (st.busy) return;
    st.busy = true; st.msg = "Keep this screen open until it's done."; paint();
    if (checking) await checking;
    st.msg = "Keep this screen open until it's done.";
    let lock = null;
    const awake = async () => { try { if (document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen"); } catch (e) {} };
    awake(); document.addEventListener("visibilitychange", awake);
    if (navigator.storage.persist) navigator.storage.persist();
    gone.clear();
    ROWS.forEach(r => row(r[0], "Waiting", 0));
    let all = true, why = "";
    for (const [k] of ROWS) {
      row(k, "Starting", 0);
      try { await SAVE[k](); }
      catch (e) {
        console.warn("offline save", k, e);
        why = e.name === "QuotaExceededError" ? "Not enough space on this device. Free some up, then tap again; it carries on from here."
          : "Stopped: the internet dropped. Tap again on wifi; it carries on from here.";
      }
      all = (await status(k)) && all;
      if (why) break;
    }
    for (const [k] of ROWS) if (st.rows[k].text === "Waiting") await status(k);
    document.removeEventListener("visibilitychange", awake);
    if (lock) lock.release().catch(() => {});
    st.busy = false;
    st.msg = all ? DONE : why || (st.needKey ? "Everything except your locked files is saved. Type the passphrase below, then tap again." : "Some files didn't save. Tap again on wifi.");
    paint();
  }

  function row(k, text, part, ok) { st.rows[k] = { text, part, ok }; paint(); }
  function view() {
    return '<button type="button" class="btn" data-offl id="offl-go">Save everything offline</button>' +
      '<p class="offl-msg" id="offl-msg" aria-live="polite"></p><div class="offl-rows">' +
      ROWS.map(r => '<div class="offl-row" id="offl-' + r[0] + '"><i></i><b>' + r[1] + "</b><span></span><em><u></u></em></div>").join("") + "</div>";
  }
  function paint() {
    const b = document.getElementById("offl-go");
    if (!b) return;
    const all = ROWS.every(r => st.rows[r[0]] && st.rows[r[0]].ok);
    b.disabled = st.busy;
    b.textContent = st.busy ? "Saving" : all ? "Check for new things to save" : "Save everything offline";
    document.getElementById("offl-msg").textContent = st.msg;
    ROWS.forEach(r => {
      const s = st.rows[r[0]], el = document.getElementById("offl-" + r[0]);
      if (!s) return;
      el.classList.toggle("ok", !!s.ok);
      el.querySelector("span").textContent = s.text;
      el.querySelector("u").style.width = 100 * s.part + "%";
    });
    if (api.onpaint) api.onpaint();
  }
  api.freeURL = freeURL; api.FCACHE = FCACHE; api.saved = () => urls(FCACHE);
  return api;
})();
