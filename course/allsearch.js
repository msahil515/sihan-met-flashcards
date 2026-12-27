/* The one search over all three apps (Sihan, 27 Dec 2026): this worker reads every word of Notes and Textbooks, main.js shows
   the results next to the app's own. It works with no internet from what is already saved on the phone:
   - Notes: notes-app/search-live.json (every book but the Archive)
   - Textbooks: the app's own page, which holds every chapter; the locked real books from docs/locked/, opened here with the
     key of Your files, never sent anywhere.
   In: {key} once, then {q, id} per search. Out: {id, q, st, left, notes, books} after each search and as each part gets ready. */
"use strict";
const ORG = self.location.origin, NOTES = ORG + "/sihan-met-flashcards/notes-app/search-live.json", BOOKS = ORG + "/sihan-psych-notes/";
const KEEP = "offline-search";   // the Update buttons leave "offline-*" alone
const st = { notes: "loading", books: "loading", real: "loading" };
let left = 0, notes = [], docs = [], ask = null;

/* the saved copy straight away, then a newer one from the internet if there is one */
async function load(u, use) {
  const keep = await caches.open(KEEP), hit = (await keep.match(u)) || (await caches.match(u));
  const age = r => r.headers.get("last-modified") || r.headers.get("etag");
  if (hit) await use(await hit.clone().text());
  const net = fetch(u, { cache: "no-cache" }).then(async r => {
    if (!r.ok) throw new Error("HTTP " + r.status);
    if (hit && age(r) === age(hit)) { if (r.body) r.body.cancel(); return; }
    const t = await r.text();
    await keep.put(u, new Response(t, { headers: { "last-modified": age(r) || "" } })).catch(() => {});   // no space: still searchable now
    await use(t);
  });
  if (hit) net.catch(() => {}); else await net;
}
const ENT = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&nbsp;": " ", "&apos;": "'" };
const ent = m => ENT[m] || (/^&#x/i.test(m) ? String.fromCodePoint(parseInt(m.slice(3), 16)) : /^&#\d/.test(m) ? String.fromCodePoint(+m.slice(2, -1)) : m);
const plain = h => h.replace(/<svg\b[\s\S]*?<\/svg>|<[^>]+>/g, " ").replace(/&#?\w+;/g, ent).replace(/\s+/g, " ");   // as plain() in Textbooks

let KEY = null, round = 0;
async function useBooks(page) {
  const me = ++round, i = page.indexOf("const DATA = ") + 13, D = JSON.parse(page.slice(i, page.indexOf("\n", i)).replace(/;\s*$/, ""));
  const by = {};
  D.books.forEach((b, o) => { if (!b.archive) by[b.key] = { k: b.key, t: b.title, s: b.subject, locked: b.locked, o }; });
  const all = D.docs.filter(d => by[d.book]).map(d => ({ b: by[d.book], n: d.num, t: d.title, x: d.html == null ? null : plain(d.html) }));
  docs = all; st.books = "ready"; answer();
  const shut = Object.values(by).filter(b => b.locked);
  left = shut.length;
  if (!KEY) { st.real = "locked"; answer(); return; }
  st.real = "loading";
  let bad = false;
  for (const b of shut) {
    try {
      const u = BOOKS + "locked/" + b.locked, r = (await caches.match(u)) || (await fetch(u));
      if (!r.ok) throw new Error("HTTP " + r.status);
      const buf = await r.arrayBuffer();
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(buf, 0, 12) }, KEY, new Uint8Array(buf, 12));
      const ch = new Map(JSON.parse(await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream("gzip"))).text()).map(c => [String(c[0]), c[1]]));
      if (me !== round) return;   // a newer Textbooks came in meanwhile
      all.forEach(d => { if (d.b === b && ch.has(String(d.n))) d.x = plain(ch.get(String(d.n))); });
      left--;
      if (left % 4 === 0) answer();
    } catch (e) { bad = true; }
  }
  st.real = bad ? "failed" : "ready"; answer();
}

/* up to 3 letters (MSE, OCD) has to stand alone: "themselves" has "mse" in it */
const re = (w, f) => {
  const s = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(w.length > 3 ? s : "(?<![a-z0-9])" + s + "(?![a-z0-9])", f);
};
function find(q) {
  const words = [...new Set(q.split(" "))], tests = words.map(w => re(w, "i")), whole = re(q, "i"), byLen = words.slice().sort((a, b) => b.length - a.length);
  /* one book or chapter: how often, and its first lines, each with which plain match it is (n), so the reader opens right there */
  function look(title, x, lines) {
    x = x || "";
    if (!tests.every(t => t.test(title) || t.test(x))) return null;
    const inT = tests.every(t => t.test(title)), f = whole.test(x) ? q : byLen.find(w => re(w, "i").test(x)) || "", l = [];
    let c = 0;
    if (f) for (const m of x.matchAll(re(f, "gi"))) {
      if (c++ < lines) {
        const a = Math.max(0, m.index - 55), from = a ? x.indexOf(" ", a) + 1 : 0, z = m.index + f.length + 85;
        const all = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
        l.push({ s: (from ? "..." : "") + x.slice(from > m.index ? a : from, z) + (z < x.length ? "..." : ""), n: (x.slice(0, m.index + f.length).match(all) || []).length - 1 });
      }
      if (c > 9999) break;
    }
    return { c, l, f, inT, s: (inT ? 1e6 : 0) + (f === q ? 1e4 : 0) + Math.min(c, 9999) };
  }
  const top = l => l.sort((a, b) => b.s - a.s);
  const N = top(notes.map(b => { const r = look(b.title, b.text, 3); return r && { ...r, k: b.slug, t: b.title }; }).filter(Boolean));
  const B = top(docs.map(d => { const r = look(d.t, d.x, 2); return r && { ...r, k: d.b.k, ch: d.n, t: d.t, b: d.b.s }; }).filter(Boolean));
  const seen = new Set(), named = docs.map(d => d.b).filter(b => !seen.has(b.k) && seen.add(b.k) && tests.every(t => t.test(b.t + " " + b.s))).map(b => ({ k: b.k, t: b.t }));
  return { notes: { n: N.length, l: N.slice(0, 40) }, books: { n: B.length, l: B.slice(0, 60), named } };
}
function answer() {
  if (!ask) return;
  postMessage(Object.assign({ id: ask.id, q: ask.q, st: Object.assign({}, st), left }, find(ask.q)));
}
self.onmessage = async e => {
  if ("q" in e.data) { ask = e.data; answer(); return; }
  if (e.data.key) KEY = await crypto.subtle.importKey("raw", Uint8Array.from(atob(e.data.key), c => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]).catch(() => null);
  load(NOTES, t => { notes = JSON.parse(t); st.notes = "ready"; answer(); }).catch(() => { if (st.notes !== "ready") { st.notes = "failed"; answer(); } });
  load(BOOKS, useBooks).catch(() => { if (st.books !== "ready") { st.books = st.real = "failed"; answer(); } });
};
