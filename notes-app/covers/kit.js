/* The Notes app's book covers: the kit. Sihan, 12 Dec 2026: "in the notes, do the same thing for the covers: not just a
   random gradient. Put a proper cover like you did in textbooks."
   Drawn with the Textbooks cover kit (sihan-psych-notes scripts/covers/art.js, loaded first; it exposes Covers.lib), so
   both apps' covers read as one family. Two printed-book layouts here; each book's art and words live in live.js (the
   subject shelves) and archive.js (the entrance-prep shelves). Every cover is an original design. Driven by render.cjs.
   Notes.add(slug, o) registers one book; o.alias = a Textbooks cover key draws that book's cover (same book, same cover). */
(function () {
  "use strict";
  var C = window.Covers, L = C.lib, W = L.W, H = L.H, X0 = L.X0, X1 = L.X1, hex = L.hex;
  var SANS = "'Avenir Next'", SERIF = "Baskerville";
  var BOOKS = {};

  // the art's box: {x, y, w, h}; o carries the colours (o.fg, o.acc, o.ink ...) to the art function
  function art(ctx, R, o, box) { ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip(); o.art(ctx, R, box, o); ctx.restore(); }

  // "panel": the art fills the board above, a printed colour panel below carries the title (like Social Psychology)
  function panel(ctx, R, o) {
    L.fillBg(ctx, o.bg[0], o.bg[1], o.cx, o.cy);
    art(ctx, R, o, { x: 0, y: 0, w: W, h: 780 });
    ctx.fillStyle = o.panel; ctx.fillRect(0, 780, W, H - 780);
    if (o.rule) L.rule(ctx, 0, 780, W, o.rule, 10);
    var y = 902;
    if (o.kicker) { L.caps(ctx, o.kicker, { x: X0, y: 852, w: X1 - X0, weight: 700, max: 22, family: SANS, color: o.acc, track: 0.24, lines: 1 }); y = 930; }
    y = L.text(ctx, o.title, { x: X0, y: y, w: X1 - X0, weight: 800, max: o.size || 78, min: 34, family: o.font || SANS, color: o.ink, lines: o.lines || 2, lh: 1, track: o.font ? 0 : -0.03 });
    if (o.sub) L.text(ctx, o.sub, { x: X0, y: y + 38, w: X1 - X0, weight: 500, max: 27, min: 20, family: SANS, color: hex(o.ink, 0.72), lines: 2, lh: 1.2 });
    if (o.by) L.caps(ctx, o.by, { x: X0, y: 1112, w: X1 - X0, weight: 600, max: 19, family: SANS, color: hex(o.ink, 0.85), lines: 1 });
    L.imprint(ctx, X0, 1160, hex(o.ink, 0.6));
  }
  // "top": the title on the board at the top, the art below it (like DSM-5-TR); light boards work too (paper)
  function top(ctx, R, o) {
    L.fillBg(ctx, o.bg[0], o.bg[1], o.cx || 400, o.cy || 760);
    if (o.kicker) L.caps(ctx, o.kicker, { x: X0, y: 118, w: X1 - X0, weight: 700, max: 22, family: SANS, color: o.acc, track: 0.28, lines: 1 });
    var y = L.text(ctx, o.title, { x: X0, y: 206, w: X1 - X0, weight: 800, max: o.size || 82, min: 34, family: o.font || SANS, color: o.ink, lines: o.lines || 3, lh: 1, track: o.font ? 0 : -0.03 });
    if (o.sub) y = L.text(ctx, o.sub, { x: X0, y: y + 40, w: X1 - X0, weight: 500, max: 28, min: 20, family: SANS, color: hex(o.ink, 0.72), lines: 2, lh: 1.2 });
    var t = Math.max(y + 36, o.artTop || 430);
    art(ctx, R, o, { x: 0, y: t, w: W, h: 1086 - t });
    if (o.foot) L.text(ctx, o.foot, { x: X0, y: 1128, w: X1 - X0, weight: 500, max: 25, min: 18, family: SANS, color: hex(o.ink, 0.72), lines: 1 });
    L.imprint(ctx, X0, 1170, hex(o.ink, 0.45));
  }
  var LAYOUT = { panel: panel, top: top };

  window.Notes = {
    SANS: SANS, SERIF: SERIF, L: L,
    add: function (slug, o) {
      BOOKS[slug] = o;
      if (o.alias) { var tb = L.B[o.alias]; C.add(slug, function (ctx, R) { tb(ctx, R); }); return; }  // looked up first: a slug can be its own Textbooks key
      C.add(slug, function (ctx, R) { (o.draw || LAYOUT[o.layout || "top"])(ctx, R, o); });
    },
    keys: function () { return Object.keys(BOOKS); },
    get: function (slug) { return BOOKS[slug]; }
  };
})();
