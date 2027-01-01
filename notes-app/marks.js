/* marks.js: S Pen marking in the reader (Sihan, 27 Dec 2026: "make the notes app s pen marking compatible").

   The pen (or a mouse) marks; a finger still turns pages and scrolls. app.js calls attach() once a book is laid out,
   layout() whenever the page is laid out again, toggle() from the pen button and list() for the Marks tab.

   Every mark is tied to the words under it, not to a place on the page:
     highlight  o, n = where it starts and how long it is, counted in the book's letters without spaces
     pen line   o = the letter it was drawn next to, d = its points measured from that letter
   q, p, s are the words themselves and the 30 letters before and after, so a mark finds its words again after the book
   is rebuilt. If they are gone, the mark stays in the list as "words changed" instead of being dropped.
     on a picture (a figure, or a scanned page of A. K. Singh) a pen line has b = which picture, and f = how wide the
     picture was, instead of words
   Saved in IndexedDB "nfe-marks", one record per mark, so two open tabs can't overwrite each other.

   This one file runs in Notes (each book in its own frame), in Textbooks (one page, a chapter at a time; its build
   puts scripts/marks.js in the page) and in the M.Clin.Psy app (course/marks.js, one page). Keep the three copies the
   same. What only the last two pass to attach():
     area   the part of the page the pen marks; everything else (bars, buttons) works as usual
     night  the selector of the dark page
     book, title(slug), open(slug)   the start of this book's slugs, a chapter's name, and opening it
     names  what the Marks list calls the book and the open chapter, if not "this book" and "This chapter"
     pic(x, y), picEl(key), scan(el)   the picture at a point as {b, el, day}, the picture again, is this a scanned page */
window.Marks = (function () {
  "use strict";
  var KEY = "nfe:mark", COLORS = ["Yellow", "Green", "Pink", "Blue"], INKS = ["Black or white", "Red", "Blue", "Green"];
  var HL_RGB = ["255,214,10", "52,199,89", "255,80,140", "64,156,255"];
  var PEN_DAY = ["#1d1d1f", "#d70015", "#0060df", "#1b8a43"], PEN_NIGHT = ["#ffffff", "#ff5f57", "#5ab0ff", "#4cd97b"];
  var SVGNS = "http://www.w3.org/2000/svg", PEN_W = 2.4, REACH = 12;   /* REACH: how close the eraser has to come, px */

  var S = { on: false, tool: "pen", pen: 0, hl: 0 };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  var C = null;                 /* the open book: {slug, doc, win, art, go, where, toast, fs}, and the extras above */
  var GOTO = null;              /* GOTO: a mark in another chapter to go to once that chapter is open */
  var ITEMS = [], UNDO = [];
  var IX = null;                /* the book's letters: {T, nodes, starts, at} */
  var SVG = null, CAN = null, DRAW = null, LASTG = null, lastPen = 0, lastUp = 0;

  /* ---------- storage ---------- */
  var DB = null;
  function db() {
    return DB || (DB = new Promise(function (ok, no) {
      var r = indexedDB.open("nfe-marks", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("marks", { keyPath: "id" }).createIndex("slug", "slug"); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { DB = null; no(r.error); };
    }));
  }
  function read(slug) {   /* one book's marks (or the slugs in a range), or all of them */
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var st = d.transaction("marks").objectStore("marks"), r = slug ? st.index("slug").getAll(slug) : st.getAll();
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { no(r.error); };
      });
    });
  }
  function write(add, del) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var tx = d.transaction("marks", "readwrite"), st = tx.objectStore("marks");
        del.forEach(function (it) { st.delete(it.id); });
        add.forEach(function (it) {
          var o = {};
          Object.keys(it).forEach(function (k) { if (k.charAt(0) !== "_") o[k] = it[k]; });
          st.put(o);
        });
        tx.oncomplete = ok;
        tx.onerror = tx.onabort = function () { no(tx.error); };
      });
    });
  }
  function save(add, del) {
    write(add, del).catch(function () { C && C.toast("That mark could not be saved. The device may be out of space."); });
  }

  /* ---------- the book's letters ---------- */
  function index() {
    if (IX) return IX;
    var w = C.doc.createTreeWalker(C.art, 4), n, T = [], nodes = [], starts = [], at = new Map(), len = 0;
    while ((n = w.nextNode())) {
      if (/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue;
      var t = n.data.replace(/\s+/g, "");
      at.set(n, nodes.length); nodes.push(n); starts.push(len); T.push(t); len += t.length;
    }
    return (IX = { T: T.join(""), nodes: nodes, starts: starts, at: at });
  }
  function point(k) {   /* letter number -> its text node and place in it */
    var a = index().starts, lo = 0, hi = a.length - 1;
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (a[m] <= k) lo = m; else hi = m - 1; }
    var d = IX.nodes[lo].data, left = k - a[lo], i = 0;
    for (; i < d.length; i++) if (!/\s/.test(d.charAt(i)) && left-- === 0) break;
    return { n: IX.nodes[lo], i: i };
  }
  function letter(n, i) { return index().starts[IX.at.get(n)] + n.data.slice(0, i).replace(/\s+/g, "").length; }
  function rangeOf(a, b) {
    var r = C.doc.createRange(), p = point(a), q = point(b - 1);
    r.setStart(p.n, p.i); r.setEnd(q.n, q.i + 1);
    return r;
  }
  function charRect(k) {
    var r = rangeOf(k, k + 1).getClientRects()[0];
    return r && (r.width || r.height) ? r : null;
  }
  function rectOf(it) {   /* where the letter or the picture a mark hangs on is now */
    if (!it.b) {
      if (!(it._at >= 0)) return null;
      var w = point(it._at).n.parentElement;
      return w.checkVisibility && !w.checkVisibility() ? null : charRect(it._at);   /* a closed answer still has a place on the page */
    }
    var e = C.picEl && C.picEl(it.b), r = e && e.getBoundingClientRect();
    return r && r.width ? r : null;
  }
  function unit(it, r) { return it.b ? r.width : C.fs(); }   /* what a mark grows and shrinks with */
  function before(el) {   /* how many letters come before a picture: its place in the list */
    var a = index().nodes, lo = 0, hi = a.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (a[m].compareDocumentPosition(el) & 4) lo = m + 1; else hi = m; }
    return lo < a.length ? IX.starts[lo] : IX.T.length;
  }
  function context(o, n) {
    var T = index().T;
    return { o: o, q: T.substr(o, n), p: T.slice(Math.max(0, o - 30), o), s: T.substr(o + n, 30) };
  }
  function locate(it) {   /* where the mark's words are now, -1 if they are gone */
    if (it.b) { var e = C.picEl && C.picEl(it.b); return e ? before(e) : -1; }
    var T = index().T, q = it.q, p = it.p, s = it.s;
    if (T.substr(it.o, q.length) === q && T.slice(Math.max(0, it.o - p.length), it.o) === p) return it.o;
    function near(str, skip) {
      var best = -1, i = T.indexOf(str);
      while (i !== -1) { if (best < 0 || Math.abs(i + skip - it.o) < Math.abs(best - it.o)) best = i + skip; i = T.indexOf(str, i + 1); }
      return best;
    }
    var k = near(p + q, p.length);
    if (k < 0) k = near(q + s, 0);
    if (k < 0 && q.length >= 12) k = near(q, 0);
    return k;
  }

  /* ---------- painting ---------- */
  function night() { return C.night || 'html[data-mode="dark"]'; }
  function css() {
    function hl(sel, a) {
      return HL_RGB.map(function (c, i) { return sel + "::highlight(mk-" + i + "){background-color:rgba(" + c + "," + a + ")}"; }).join("");
    }
    function ink(sel, l) { return l.map(function (c, i) { return sel + ".mk-ink .c" + i + "{stroke:" + c + "}"; }).join(""); }
    return hl("", 0.45) + hl(night() + " ", 0.42) + ink("", PEN_DAY) + ink(night() + " ", PEN_NIGHT) + ink("html ", PEN_DAY).replace(/\.c/g, ".day.c") +
      ".mk-ink{position:absolute!important;left:0;top:0;width:1px;height:1px;margin:0;overflow:visible;pointer-events:none;z-index:5}" +
      ".mk-ink path{fill:none;stroke-width:" + PEN_W + ";stroke-linecap:round;stroke-linejoin:round}" +
      ".mk-can{position:fixed;left:0;top:0;pointer-events:none;z-index:6}" +
      "html.mk-on " + (C.area || "body") + "{cursor:crosshair}";
  }
  function paintHl(live) {
    var W = C.win;
    if (!W.Highlight || !W.CSS.highlights) return;
    COLORS.forEach(function (_, c) {
      var rs = ITEMS.filter(function (it) { return it.k === "h" && it.c === c && it._at >= 0; })
        .map(function (it) { return (it._r = rangeOf(it._at, it._at + it.q.length)); });
      if (live && live.c === c) rs.push(rangeOf(live.a, live.b));
      var h = new W.Highlight();
      rs.forEach(function (r) { h.add(r); });
      h.priority = live && live.c === c ? 2 : 1;
      W.CSS.highlights.set("mk-" + c, h);
    });
  }
  function pathD(d) {
    var s = "M" + d[0] + " " + d[1];
    if (d.length < 4) return s + "l0.01 0";
    for (var i = 2; i < d.length - 2; i += 2) s += "Q" + d[i] + " " + d[i + 1] + " " + (d[i] + d[i + 2]) / 2 + " " + (d[i + 1] + d[i + 3]) / 2;
    return s + "L" + d[d.length - 2] + " " + d[d.length - 1];
  }
  function place(it, o) {   /* put a pen line next to its letter; o = the SVG's own corner */
    var r = rectOf(it);
    it._el.style.display = r ? "" : "none";
    if (!r) return;
    it._x = r.left - o.left; it._y = r.top - o.top; it._z = unit(it, r) / it.f;
    it._el.setAttribute("transform", "translate(" + it._x + " " + it._y + ") scale(" + it._z + ")");
  }
  function show(it) {
    if (it._at == null) it._at = locate(it);
    if (it.k !== "p") return;
    if (!it._el) {
      it._el = C.doc.createElementNS(SVGNS, "path");
      it._el.setAttribute("d", pathD(it.d));
      it._el.setAttribute("class", (it.day ? "day " : "") + "c" + it.c);   /* day: a white figure stays white at night */
    }
    SVG.appendChild(it._el);
    place(it, SVG.getBoundingClientRect());
  }
  function layout() {
    if (!C || !SVG) return;
    var o = SVG.getBoundingClientRect();
    ITEMS.forEach(function (it) { if (it.k === "p") place(it, o); });
  }

  /* ---------- changes: every one goes through here, so every one can be undone ---------- */
  function apply(add, del) {
    del.forEach(function (it) { ITEMS.splice(ITEMS.indexOf(it), 1); if (it._el) it._el.remove(); });
    add.forEach(function (it) { ITEMS.push(it); show(it); });
    paintHl();
  }
  function commit(add, del) {
    if (!add.length && !del.length) return;
    apply(add, del); save(add, del);
    UNDO.push({ add: add, del: del });
    if (UNDO.length > 100) UNDO.shift();
    paintBar();
    if (add.length && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  }
  function undo() {
    var u = UNDO.pop();
    if (!u) return;
    apply(u.del, u.add); save(u.del, u.add);
    LASTG = null;
    paintBar();
  }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- highlighter ---------- */
  function caret(x, y) {
    var d = C.doc, n, i, p;
    if (d.caretPositionFromPoint) { p = d.caretPositionFromPoint(x, y); if (p) { n = p.offsetNode; i = p.offset; } }
    else { p = d.caretRangeFromPoint(x, y); if (p) { n = p.startContainer; i = p.startOffset; } }
    return n && n.nodeType === 3 && index().at.has(n) ? { n: n, i: i } : null;
  }
  var WORD = /[\p{L}\p{N}\p{M}'’\-]/u;
  function wholeWords(a, b) {   /* two carets -> [first letter, last letter + 1], grown to whole words */
    if (letter(a.n, a.i) > letter(b.n, b.i) || (a.n === b.n && a.i > b.i)) { var t = a; a = b; b = t; }
    var i = a.i, j = b.i, d = a.n.data, e = b.n.data;
    if (WORD.test(d.charAt(i))) while (i > 0 && WORD.test(d.charAt(i - 1))) i--;
    if (j > 0 && WORD.test(e.charAt(j - 1))) while (j < e.length && WORD.test(e.charAt(j))) j++;
    return [letter(a.n, i), letter(b.n, j)];
  }
  function words(a, b) {   /* the highlighted text for the list, with a space between blocks */
    var p = point(a), q = point(b - 1), i = IX.at.get(p.n), z = IX.at.get(q.n), s = "";
    for (; i <= z; i++) {
      var n = IX.nodes[i], t = n.data.slice(n === p.n ? p.i : 0, n === q.n ? q.i + 1 : undefined);
      s += (C.win.getComputedStyle(n.parentNode).display === "inline" ? "" : " ") + t;
    }
    return s.replace(/\s+/g, " ").trim();
  }
  function makeHl(a, b, c) {
    var it = context(a, b - a);
    it.id = newId(); it.slug = C.slug; it.k = "h"; it.c = c; it.x = words(a, b); it.t = Date.now(); it._at = a;
    return it;
  }
  function addHl(a, b) {   /* the same colour joins up, another colour takes over the words it covers */
    var add = [], del = [], a0 = a, b0 = b;
    ITEMS.forEach(function (it) {
      if (it.k !== "h" || it._at < 0) return;
      var s = it._at, e = s + it.q.length;
      if (e < a0 || s > b0 || (it.c !== S.hl && (e === a0 || s === b0))) return;
      del.push(it);
      if (it.c === S.hl) { a = Math.min(a, s); b = Math.max(b, e); }
      else {
        if (s < a0) add.push(makeHl(s, a0, it.c));
        if (e > b0) add.push(makeHl(b0, e, it.c));
      }
    });
    add.push(makeHl(a, b, S.hl));
    commit(add, del);
  }

  /* ---------- pen ---------- */
  function nearestLetter(x, y) {
    var c = caret(x, y), k, W = C.win.innerWidth, H = C.win.innerHeight;
    if (c) {
      k = Math.min(letter(c.n, c.i), IX.T.length - 1);
      var r = charRect(k);
      if (r && r.left >= 0 && r.left < W && r.bottom > 0 && r.top < H) return k;
    }
    // a picture or an empty part of the page: the closest words on screen
    var best = -1, bd = Infinity;
    index().nodes.forEach(function (n, i) {
      if (!n.data.trim()) return;
      var r = n.parentNode.getBoundingClientRect();
      if (r.right < 0 || r.left > W || r.bottom < 0 || r.top > H) return;
      r = charRect(IX.starts[i]);
      if (!r || r.left < 0 || r.left > W || r.top < 0 || r.top > H) return;
      var d = Math.hypot(r.left - x, r.top - y);
      if (d < bd) { bd = d; best = IX.starts[i]; }
    });
    return best;
  }
  function addStroke(P) {
    var xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), fs = C.fs();
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), w = Math.max.apply(null, xs) - x0, h = Math.max.apply(null, ys) - y0;
    var g = LASTG, r = g && Date.now() - g.t < 4000 && rectOf(g);
    // lines written one after another, close together, keep the same letter: a handwritten word moves as one piece
    if (!r || Math.hypot(Math.max(g.x0 - x0 - w, x0 - g.x1, 0), Math.max(g.y0 - y0 - h, y0 - g.y1, 0)) > 60 ||
        (!g.b && Math.hypot(x0 - r.left, y0 - r.top) > 420)) {
      var pic = C.pic && C.pic(x0 + w / 2, y0 + h / 2);
      // an underline belongs to the words above it, anything else to the words it is on
      var k = pic ? before(pic.el) : nearestLetter(x0 + 2, h < fs * 0.6 && w > 2 * h ? y0 - fs * 0.4 : y0 + h / 2);
      if (k < 0) { C.toast("There are no words on this page to attach that to."); return; }
      g = { id: newId(), _at: k, a: pic ? { o: k, q: "", p: "", s: "", b: pic.b } : context(k, 1), x0: x0, y0: y0, x1: x0 + w, y1: y0 + h };
      if (pic) { g.b = pic.b; if (pic.day) g.a.day = 1; }
      r = rectOf(g); g.f = unit(g, r);
    }
    g.t = Date.now(); g.x0 = Math.min(g.x0, x0); g.y0 = Math.min(g.y0, y0); g.x1 = Math.max(g.x1, x0 + w); g.y1 = Math.max(g.y1, y0 + h);
    LASTG = g;
    var z = unit(g, r) / g.f, d = [];
    P.forEach(function (p) { d.push(Math.round((p[0] - r.left) / z * 10) / 10, Math.round((p[1] - r.top) / z * 10) / 10); });
    commit([Object.assign({ id: newId(), slug: C.slug, k: "p", c: S.pen, g: g.id, f: g.f, d: d, t: g.t, _at: g._at }, g.a)], []);
  }
  function sizeCanvas(at) {
    var pic = C.pic && C.pic(at.clientX, at.clientY), W = C.win.innerWidth, H = C.win.innerHeight, z = C.win.devicePixelRatio || 1;
    CAN.width = W * z; CAN.height = H * z; CAN.style.width = W + "px"; CAN.style.height = H + "px";
    var x = CAN.getContext("2d");
    x.scale(z, z); x.lineCap = x.lineJoin = "round"; x.lineWidth = PEN_W * (LASTG && !LASTG.b ? C.fs() / LASTG.f : 1);
    x.strokeStyle = (C.doc.documentElement.matches(night()) && !(pic && pic.day) ? PEN_NIGHT : PEN_DAY)[S.pen];
    return x;
  }

  /* ---------- eraser ---------- */
  function eraseAt(x, y) {
    var o = SVG.getBoundingClientRect();
    ITEMS.slice().forEach(function (it) {
      var hit = false;
      if (it.k === "h") {
        hit = (DRAW.rects.get(it) || []).some(function (r) { return x > r.left - 3 && x < r.right + 3 && y > r.top - 3 && y < r.bottom + 3; });
      } else if (it._at >= 0 && it._el.style.display !== "none") {
        var px = (x - o.left - it._x) / it._z, py = (y - o.top - it._y) / it._z, d = it.d, R = REACH / it._z;
        for (var i = 0; i < d.length && !hit; i += 2) {
          var ax = d[i], ay = d[i + 1], bx = i + 2 < d.length ? d[i + 2] : ax, by = i + 2 < d.length ? d[i + 3] : ay;
          var L = (bx - ax) * (bx - ax) + (by - ay) * (by - ay), t = L ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L)) : 0;
          hit = Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)) < R;
        }
      }
      if (hit) { DRAW.gone.push(it); apply([], [it]); }
    });
  }

  /* ---------- the pen on the page ---------- */
  function stop(e) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); }
  function mine(e) {   /* on the page itself, not on a bar or a button around it */
    return S.on && C && (!C.area || (e.target.closest && !!e.target.closest(C.area)));
  }
  function down(e) {
    if (!mine(e) || e.pointerType === "touch" || (e.pointerType === "mouse" && e.button !== 0) || DRAW) return;
    stop(e);
    lastPen = Date.now();
    try { C.doc.documentElement.setPointerCapture(e.pointerId); } catch (er) {}
    // 32 = the eraser end of a pen, 2 = its side button
    DRAW = { id: e.pointerId, tool: e.buttons & 34 ? "erase" : S.tool === "hl" && C.scan && C.scan(e.target) ? "none" : S.tool, P: [], gone: [], from: null, sel: null };
    if (DRAW.tool === "pen") DRAW.ctx = sizeCanvas(e);
    if (DRAW.tool === "erase") {
      DRAW.rects = new Map();
      ITEMS.forEach(function (it) { if (it.k === "h" && it._r) DRAW.rects.set(it, Array.prototype.slice.call(it._r.getClientRects())); });
    }
    step(e.clientX, e.clientY);
  }
  function step(x, y) {
    var P = DRAW.P, l = P[P.length - 1];
    if (l && Math.hypot(x - l[0], y - l[1]) < 0.8) return;
    P.push([x, y]);
    if (DRAW.tool === "erase") eraseAt(x, y);
    else if (DRAW.tool === "pen") {
      var c = DRAW.ctx, n = P.length;
      c.beginPath();
      // the same curve pathD draws, a piece at a time
      if (n < 3) { c.moveTo(P[0][0], P[0][1]); c.lineTo(n < 2 ? x + 0.01 : (P[0][0] + x) / 2, n < 2 ? y : (P[0][1] + y) / 2); }
      else {
        var a = P[n - 3], b = P[n - 2];
        c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        c.quadraticCurveTo(b[0], b[1], (b[0] + x) / 2, (b[1] + y) / 2);
      }
      c.stroke();
    }
  }
  function move(e) {
    if (e.pointerType === "pen") lastPen = Date.now();   /* hovering counts too: the palm lands before the tip */
    if (!DRAW || e.pointerId !== DRAW.id) return;
    stop(e);
    var l = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (l.length ? l : [e]).forEach(function (q) { step(q.clientX, q.clientY); });
    if (DRAW.tool === "hl") {
      var c = caret(e.clientX, e.clientY);
      if (!c) return;
      if (!DRAW.from) DRAW.from = caret(DRAW.P[0][0], DRAW.P[0][1]) || c;
      DRAW.sel = wholeWords(DRAW.from, c);
      paintHl(DRAW.sel[1] > DRAW.sel[0] ? { a: DRAW.sel[0], b: DRAW.sel[1], c: S.hl } : null);
    }
  }
  function up(e) {
    if (!DRAW || e.pointerId !== DRAW.id) return;
    stop(e);
    lastPen = lastUp = Date.now();
    var D = DRAW;
    DRAW = null;
    if (D.tool === "pen") { CAN.width = 0; addStroke(D.P); }
    else if (D.tool === "erase") { apply(D.gone, []); commit([], D.gone); }
    else if (D.tool === "none") C.toast("This page is a picture, so the highlighter can't pick out its words. Use the pen here.");
    else if (D.sel && D.sel[1] > D.sel[0]) addHl(D.sel[0], D.sel[1]);
    else paintHl();
  }
  function wire(win) {
    if (win.mkWired) return;   /* Textbooks: the same page for every chapter */
    win.mkWired = true;
    var o = { capture: true, passive: false };
    win.addEventListener("pointerdown", down, o);
    win.addEventListener("pointermove", move, o);
    win.addEventListener("pointerup", up, o);
    win.addEventListener("pointercancel", up, o);
    // the pen sends touch events as well: they must not scroll, select or turn the page, and neither must a resting palm
    ["touchstart", "touchmove", "touchend", "touchcancel"].forEach(function (t) {
      win.addEventListener(t, function (e) { if (mine(e) && (DRAW || Date.now() - lastPen < 350)) stop(e); }, o);
    });
    ["mousedown", "dragstart"].forEach(function (t) { win.addEventListener(t, function (e) { if (mine(e)) e.preventDefault(); }, o); });
    ["click", "contextmenu"].forEach(function (t) {
      // after a stroke the click can land on the root element, which held the pen
      win.addEventListener(t, function (e) { if ((mine(e) || (S.on && e.target === C.doc.documentElement)) && (DRAW || Date.now() - lastUp < 600)) stop(e); }, o);
    });
  }

  /* ---------- the toolbar ---------- */
  var IC = {
    pen: '<path d="M4 20l1.2-4.6L16.4 4.2a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8z"/><path d="M14.5 6.1l3.4 3.4"/>',
    hl: '<path d="M9 14.5l-1.5-1.5a1.4 1.4 0 0 1 0-2L15 3.5l5.5 5.5L13 16.5a1.4 1.4 0 0 1-2 0z"/><path d="M8.5 14l-3 3 1.5 1.5h2l1-1M4 21h16"/>',
    erase: '<path d="M8 19.5l-4.3-4.3a1.6 1.6 0 0 1 0-2.3L12.5 4a1.6 1.6 0 0 1 2.3 0l5 5a1.6 1.6 0 0 1 0 2.3L11.5 19.5z"/><path d="M8.3 8.3l7.3 7.3M8 19.5h12"/>',
    undo: '<path d="M8.5 5L4 9.5 8.5 14"/><path d="M4 9.5h10a5.5 5.5 0 0 1 0 11h-3"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }
  function el(id) { return document.getElementById(id); }
  function paintBar() {
    var b = el("mkBar");
    document.body.classList.toggle("marking", S.on);
    document.querySelectorAll("#mkBtn, .mk-btn").forEach(function (btn) { btn.classList.toggle("on", S.on); });
    if (C) C.doc.documentElement.classList.toggle("mk-on", S.on);
    if (!b) return;
    var hl = S.tool === "hl", cur = hl ? S.hl : S.pen;
    b.innerHTML = [["pen", "Pen"], ["hl", "Highlighter"], ["erase", "Eraser"]].map(function (t) {
      return '<button type="button" data-mk="' + t[0] + '" aria-label="' + t[1] + '" title="' + t[1] + '"' + (S.tool === t[0] ? ' class="on"' : '') + '>' + ic(t[0]) + '</button>';
    }).join("") + '<i></i>' + (hl ? COLORS : INKS).map(function (n, i) {
      var c = hl ? "rgb(" + HL_RGB[i] + ")" : i ? PEN_NIGHT[i] : "linear-gradient(135deg,#fff 50%,#1d1d1f 50%)";
      return '<button type="button" class="mk-c' + (cur === i && S.tool !== "erase" ? " on" : "") + '" data-c="' + i + '" aria-label="' + n + '" title="' + n + '"' +
        (S.tool === "erase" ? " disabled" : "") + '><b style="background:' + c + '"></b></button>';
    }).join("") + '<i></i><button type="button" data-mk="undo" aria-label="Undo" title="Undo"' + (UNDO.length ? "" : " disabled") + '>' + ic("undo") + '</button>' +
      '<button type="button" data-mk="list" aria-label="Your marks" title="Your marks">' + ic("list") + '</button>' +
      '<button type="button" data-mk="close" aria-label="Stop marking" title="Stop marking">' + ic("close") + '</button>';
  }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} paintBar(); }
  function toggle() {
    S.on = !S.on; keep();
    if (S.on && C) C.toast("Mark with the S Pen. Your finger still turns pages and scrolls.");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#mkBar button");
    if (!b) return;
    var t = b.getAttribute("data-mk"), c = b.getAttribute("data-c");
    if (c != null) { S[S.tool] = +c; keep(); }
    else if (t === "undo") undo();
    else if (t === "list") C && C.openList();
    else if (t === "close") toggle();
    else { S.tool = t; keep(); }
  });

  /* ---------- the Marks tab: everything marked in this book, and the backup ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function entries(items) {
    var out = [], by = {};
    items.forEach(function (it) {
      if (it.k === "h") out.push({ at: it._at == null ? it.o : it._at, o: it.o, items: [it] });
      else if (by[it.g]) by[it.g].items.push(it);
      else out.push(by[it.g] = { at: it._at == null ? it.o : it._at, o: it.o, items: [it] });
    });
    return out.sort(function (a, b) { return (a.at < 0 ? a.o : a.at) - (b.at < 0 ? b.o : b.at); });
  }
  function thumb(items) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    items.forEach(function (it) {
      for (var i = 0; i < it.d.length; i += 2) {
        x0 = Math.min(x0, it.d[i]); x1 = Math.max(x1, it.d[i]); y0 = Math.min(y0, it.d[i + 1]); y1 = Math.max(y1, it.d[i + 1]);
      }
    });
    var w = Math.max(24, x1 - x0 + 8), h = Math.max(16, y1 - y0 + 8), z = Math.min(1, 230 / w, 90 / h);
    return '<svg class="mk-th" width="' + Math.round(w * z) + '" height="' + Math.round(h * z) + '" viewBox="' + [x0 - 4, y0 - 4, w, h].join(" ") + '" role="img" aria-label="Handwriting">' +
      items.map(function (it) { return '<path d="' + pathD(it.d) + '" stroke="' + PEN_NIGHT[it.c] + '"/>'; }).join("") + '</svg>';
  }
  function row(g, attr, w, x) {
    var it = g.items[0];
    return '<div class="mk-row"><button type="button" class="fh" ' + attr + (g.at < 0 ? " disabled" : "") + '><span class="fh-s">' +
      (it.k === "h" ? '<span class="mk-q" style="--h:' + HL_RGB[it.c] + '">' + esc(it.x.length > 220 ? it.x.slice(0, 220) + "…" : it.x) + '</span>' : thumb(g.items)) +
      '<small>' + esc(w.sec) + '</small></span><span class="fh-p">' + w.page + '</span></button>' + x + '</div>';
  }
  function list() {   /* Textbooks: this chapter's marks, then the book's other chapters */
    var c = C;
    if (!c || !c.book) { fill([]); return; }
    read(IDBKeyRange.bound(c.book, c.book + "\uffff")).then(function (all) {
      if (C !== c) return;
      var by = {};
      all.forEach(function (it) { if (it.slug !== c.slug && c.title(it.slug)) (by[it.slug] = by[it.slug] || []).push(it); });
      fill(Object.keys(by).map(function (s) { return { slug: s, title: c.title(s), L: entries(by[s]) }; })
        .sort(function (a, b) { return a.title.i - b.title.i; }));
    }).catch(function () { if (C === c) fill([]); });
  }
  function fill(others) {
    var box = el("pMarks");
    if (!box || !C) return;
    var N = C.names || ["this book", "This chapter"], L = entries(ITEMS), n = others.reduce(function (t, o) { return t + o.L.length; }, L.length);
    box.innerHTML = '<div class="find-sum">' + (n ? n + (n === 1 ? " mark" : " marks") + " in " + N[0] :
        "Nothing marked in " + N[0] + " yet. Tap the pen button at the top, then write or highlight with the S Pen.") + '</div>' +
      (C.book && L.length ? '<div class="mk-ch">' + N[1] + '</div>' : "") +
      L.map(function (g, i) {
        var it = g.items[0], w = g.at < 0 ? { page: "", sec: (it.b ? "The picture" : "The words") + " here " + (it.b ? "has" : "have") + " changed since you marked this" } :
          C.where(it.b ? C.picEl(it.b) : point(g.at).n, rectOf(it));
        return row(g, 'data-go="' + i + '"', w, '<button type="button" class="mk-x" data-del="' + i + '" aria-label="Delete this mark">' + ic("close") + '</button>');
      }).join("") +
      others.map(function (o) {
        return '<div class="mk-ch">' + esc(o.title.t) + '</div>' + o.L.map(function (g) {
          return row(g, 'data-open="' + esc(o.slug) + '" data-id="' + esc(g.items[0].id) + '"', { page: "", sec: "" }, "");
        }).join("");
      }).join("") +
      '<div class="mk-bk"><b>Backup</b><p>' + (window.DriveSync && DriveSync.signedIn() ? "Marks sync with your other device." : "Marks are saved on this device only.") + ' Save a file with all of them, from Notes, Textbooks and the M.Clin.Psy app, and restore it here or on another device. Restoring adds marks, it never removes any.</p>' +
      '<button type="button" class="aa-upd" data-bk="save">Save a backup</button><button type="button" class="aa-upd" data-bk="load">Restore a backup</button>' +
      '<input type="file" id="mkFile" accept=".json,application/json" hidden></div>';
    box.onclick = function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-go")) jump(L[+b.getAttribute("data-go")].items[0]);
      else if (b.hasAttribute("data-open")) { GOTO = b.getAttribute("data-id"); C.open(b.getAttribute("data-open")); }
      else if (b.hasAttribute("data-del")) { commit([], L[+b.getAttribute("data-del")].items); list(); C.toast("Deleted. Undo is on the pen toolbar."); }
      else if (b.getAttribute("data-bk") === "save") backup();
      else if (b.getAttribute("data-bk") === "load") el("mkFile").click();
    };
    el("mkFile").onchange = function () { if (this.files[0]) restore(this.files[0]); this.value = ""; };
  }
  function jump(it) {   /* an answer or a section that is closed opens first */
    for (var e = it._at < 0 ? null : it.b ? C.picEl(it.b) : point(it._at).n; e && e !== C.art; e = e.parentNode) if (e.nodeName === "DETAILS") e.open = true;
    C.go(rectOf(it));
  }
  function backup() {
    read().then(function (all) {
      if (!all.length) { C.toast("There are no marks to back up yet."); return; }
      var n = new Date(), p = function (v) { return (v < 10 ? "0" : "") + v; }, a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "nfe-marks", v: 1, items: all })], { type: "application/json" }));
      a.download = "notes-marks-" + n.getFullYear() + "-" + p(n.getMonth() + 1) + "-" + p(n.getDate()) + ".json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      C.toast("Backup saved to Downloads: " + a.download);
    }).catch(function () { C.toast("The marks could not be read. Try again."); });
  }
  function valid(it) {
    return it && typeof it.id === "string" && typeof it.slug === "string" && typeof it.o === "number" && it.c >= 0 && it.c < 4 &&
      [it.q, it.p, it.s].every(function (v) { return typeof v === "string"; }) &&
      (it.k === "h" ? typeof it.x === "string" : it.k === "p" && it.f > 0 && Array.isArray(it.d) && it.d.length > 1 && it.d.every(isFinite));
  }
  function restore(file) {
    file.text().then(function (t) {
      var d = JSON.parse(t);
      if (d.app !== "nfe-marks" || !Array.isArray(d.items) || !d.items.every(valid)) throw 0;
      return write(d.items, []).then(function () { return load(); }).then(function () { list(); C.toast("Restored " + d.items.length + " marks from the backup."); });
    }).catch(function () { C.toast("That file could not be restored. Pick the notes-marks file you saved from here."); });
  }

  /* ---------- opening a book ---------- */
  function load() {
    var c = C;
    return read(c.slug).then(function (l) {
      if (C !== c) return;
      SVG.textContent = ""; ITEMS = l; UNDO = []; LASTG = null;
      ITEMS.forEach(show);
      paintHl(); paintBar();
      var g = GOTO && ITEMS.filter(function (it) { return it.id === GOTO; })[0];
      GOTO = null;
      if (g) jump(g);
    });
  }
  function attach(ctx) {
    C = ctx; ITEMS = []; UNDO = []; IX = null; DRAW = null; LASTG = null;
    var d = C.doc, st = d.getElementById("mk-css") || d.head.appendChild(d.createElement("style"));
    st.id = "mk-css"; st.textContent = css();
    SVG = d.createElementNS(SVGNS, "svg");
    SVG.setAttribute("class", "mk-ink"); SVG.id = "mk-ink";
    C.art.appendChild(SVG);
    CAN = d.querySelector(".mk-can") || d.body.appendChild(d.createElement("canvas"));
    CAN.className = "mk-can"; CAN.width = 0;
    // term-popover.js wraps words after the page loads, which splits the text the marks are counted on
    new C.win.MutationObserver(function (ms) {
      if (C !== ctx || ms.every(function (m) { return m.target === SVG || (m.target === C.art && [].concat.apply([], [Array.from(m.addedNodes), Array.from(m.removedNodes)]).every(function (n) { return n === SVG; })); })) return;
      IX = null;
      if (ITEMS.length) { paintHl(); layout(); }
    }).observe(C.art, { childList: true, subtree: true });
    wire(C.win);
    paintBar();
    load().catch(function () { C.toast("Your marks could not be loaded. Close the book and open it again."); });
  }

  return { attach: attach, layout: layout, toggle: toggle, list: list };
})();
