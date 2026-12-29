/* flip.js: real page turning in the reader (Sihan, 27 Dec 2026: "like the hold the paper and turn kind").

   app.js calls start() when a finger begins to pull a page, then move() and release(); auto() turns a page by itself
   after a tap. The page folds along the line halfway between where its edge was and where the edge is now, so the edge
   stays under the finger, and it can never pull away from the spine.

   Only the two to four pages that show during the turn are copied (page()), never the whole book: each copy holds just
   the blocks on that page, starting at the same height, so it breaks into the same lines. The copies are moved with
   transforms alone, which the tab's graphics chip does without repainting any text. When the turn ends, app.js moves
   the real page and the copies go.

   What app.js passes to start(), as X:
     doc, win, art, W, H   the frame, its article, its size
     n, col, pitch, pad    pages side by side, the first open page, the distance between pages, the side margin
     lo, hi                the blocks on the open pages and the ones next to them
     dir                   1 = forward, -1 = back
     heads(col)            the running head and page number of a page, as elements to copy
     done(turned)          the turn is over */
window.PageFlip = (function () {
  "use strict";
  var F = null;                          /* the turn that is happening */
  var CATCH = 140;                       /* px of pull before the edge has caught up with the finger */

  /* ---------- a copy of one page ---------- */
  function el(cls, parent, css) {
    var e = F.X.doc.createElement("div");
    e.className = cls;
    if (css) e.style.cssText = css;
    if (parent) parent.appendChild(e);
    return e;
  }
  function page(col, parent, w, ox) {        /* w = its width, ox = where its left side is on the screen */
    var X = F.X, art = X.art, o = art.getBoundingClientRect(), slot = col % X.n;
    var top0 = o.top + parseFloat(X.win.getComputedStyle(art).paddingTop), first = -1, pairs = [];
    var face = el("pf-face", parent, "width:" + w + "px;height:" + X.H + "px");
    var a = art.cloneNode(false);
    a.removeAttribute("id");
    function colAt(x) { return Math.floor((x - o.left - X.pad + 2) / X.pitch); }
    /* the blocks of box that touch this page; one block that holds a whole chapter is opened up and cut the same way */
    function take(box, out, i, end) {
      for (; i <= end; i++) {
        var k = box.children[i], r = k.getBoundingClientRect();
        if (k.id === "mk-ink" || (!r.width && !r.height) || colAt(r.right - 3) < col) continue;
        if (colAt(r.left) > col) break;
        var open = /^(DIV|SECTION|ARTICLE|MAIN|OL|UL|LI)$/.test(k.nodeName) && k.getElementsByTagName("*").length > 400;
        var c = k.cloneNode(!open), top = false;
        if (first < 0) {
          var f = k.getClientRects()[0], cut = open && colAt(f.left) < col;
          if (cut) c.style.cssText += ";margin-top:0!important;padding-top:0!important;border-top:0!important";
          else {
            first = colAt(f.left); top = true;
            el("", out, "height:" + Math.max(0, f.top - top0) + "px;margin:0;padding:0;break-after:avoid");   /* the page kept it here, so the copy must */
            c.style.setProperty("margin-top", "0", "important");
            c.style.setProperty("break-before", "auto", "important");   /* it is on its page already */
          }
        }
        /* a run of headings too long to stay together: the browser split one that says never to, so the copy may too */
        if (!open && k.getClientRects().length > 1 && X.win.getComputedStyle(k).breakInside !== "auto") c.style.cssText += ";break-inside:auto!important" + (/^H\d$/.test(k.nodeName) ? ";orphans:1;widows:1" : "");
        c.classList.remove("nfe-far");
        if (out.nodeName === "OL" && !out.querySelector("li")) out.start = box.start + i;   /* a list cut in the middle keeps its numbers */
        out.appendChild(c);
        if (open) take(k, c, 0, k.children.length - 1);
        else pairs.push([k, c]);
        /* its first child's top margin (a picture's) reaches out through it and would push the page down */
        if (top) for (var ko = k, co = c; (ko = ko.firstElementChild) && (co = co.firstElementChild) && (ko.getBoundingClientRect().top - f.top) < 0.5;) co.style.setProperty("margin-top", "0", "important");
      }
    }
    take(art, a, X.lo, X.hi);
    Array.prototype.forEach.call(a.querySelectorAll("img"), function (m) { m.decoding = "sync"; });
    if (first < 0) first = col;
    a.style.transition = "none"; a.style.willChange = "auto";
    a.style.position = "absolute"; a.style.top = "0"; a.style.left = -ox + "px";
    a.style.transform = "translateX(" + -(col - first - slot) * X.pitch + "px)";
    ink(a, first, col, o);
    face.appendChild(a);
    paint(pairs);
    X.heads(col).forEach(function (h) { h.style.left = parseFloat(h.style.left) - ox + "px"; face.appendChild(h); });
    return face;
  }
  /* the pen lines on the page (marks.js) */
  function ink(a, first, col, o) {
    var X = F.X, svg = X.doc.getElementById("mk-ink");
    if (!svg) return;
    var s = svg.cloneNode(false), x0 = o.left + (col - col % X.n) * X.pitch;
    Array.prototype.forEach.call(svg.children, function (p) {
      var r = p.getBoundingClientRect();
      if (r.right > x0 && r.left < x0 + X.W) s.appendChild(p.cloneNode(true));
    });
    s.removeAttribute("id");
    s.style.left = -first * X.pitch + "px";
    a.appendChild(s);
  }
  /* highlights and find matches live on ranges of the real text, so the copy needs ranges of its own */
  function paint(pairs) {
    var win = F.X.win, doc = F.X.doc, H = win.CSS && win.CSS.highlights;
    if (!H) return;
    H.forEach(function (h) {
      var add = [];
      h.forEach(function (r) {
        pairs.forEach(function (p) {
          if (!r.intersectsNode(p[0])) return;
          var x = doc.createTreeWalker(p[0], 4), y = doc.createTreeWalker(p[1], 4), n, m, q = doc.createRange();
          q.selectNodeContents(p[1]);
          while ((n = x.nextNode()) && (m = y.nextNode())) {
            if (n === r.startContainer) q.setStart(m, r.startOffset);
            if (n === r.endContainer) q.setEnd(m, r.endOffset);
          }
          add.push(q);
        });
      });
      add.forEach(function (q) { h.add(q); F.ranges.push([h, q]); });
    });
  }

  /* ---------- the sheet ---------- */
  function build() {
    var X = F.X, W = X.W, two = X.n === 2, fwd = X.dir > 0, S = F.S;
    var z = X.win.devicePixelRatio || 1, mid = two ? Math.round(W / 2 * z) / z : 0;   /* on a whole pixel, or the copies blur */
    var w = F.w = !two ? W : fwd ? W - mid : mid;
    F.hx = mid;                                  /* the spine */
    F.ax = two && !fwd ? 0 : W;                  /* the edge that is held */
    F.lx = two && fwd ? mid : 0;                 /* left side of the leaf that turns */
    F.rev = !two && !fwd;                        /* one page, going back: the last page comes back over this one */
    var cur = X.col, front, back, under;
    if (two) { front = fwd ? cur + 1 : cur; back = fwd ? cur + 2 : cur - 1; under = fwd ? cur + 3 : cur - 2; }
    else { front = fwd ? cur : cur - 1; under = fwd ? cur + 1 : cur; }

    var root = F.root = X.doc.createElement("div");
    root.className = "pf";
    root.style.background = "none";
    if (two) X.heads(fwd ? cur : cur + 1).forEach(function (h) { root.appendChild(h); });
    function at(x) { return "left:" + x + "px;width:" + w + "px;height:" + X.H + "px"; }
    function strip(leaf, cls) { return el("pf-strip " + cls, leaf); }

    var u = el("pf-leaf", root, at(F.lx));
    page(under, u, w, F.lx);
    F.uShade = strip(u, "pf-under");
    F.half1 = el("pf-half", root, "width:" + S + "px;height:" + S + "px");
    F.in1 = el("pf-in", F.half1);
    var fr = page(front, el("pf-leaf", F.in1, at(F.lx)), w, F.lx);
    F.half2 = el("pf-half", root, "width:" + S + "px;height:" + S + "px");
    F.in2 = el("pf-in", F.half2);
    F.drop = el("pf-drop", F.in2, at(F.lx));
    var b = el("pf-leaf", F.in2, at(F.lx));
    if (two) page(back, b, w, fwd ? mid - w : mid).style.transform = "scaleX(-1)";
    else {                                       /* the back of a single page: paper, with its own print showing through */
      var g = fr.cloneNode(true);
      g.classList.add("pf-ghost");
      b.classList.add("pf-paper");
      b.appendChild(g);
    }
    F.bShade = strip(b, "pf-back");
    X.doc.body.appendChild(root);
  }

  function px(n) { return n.toFixed(2) + "px"; }
  function draw() {
    var X = F.X, H = X.H, S = F.S, x = F.x, y = F.y, i, r, d;
    // the page is bound at the spine: no point of it can get further from the spine than it is
    for (i = 0; i < 4; i++) {
      var hy = i % 2 ? H : 0;
      r = Math.hypot(F.ax - F.hx, F.gy - hy); d = Math.hypot(x - F.hx, y - hy);
      if (d > r) { x = F.hx + (x - F.hx) * r / d; y = hy + (y - hy) * r / d; }
    }
    var s = F.ax > F.hx ? 1 : -1, dx = F.ax - x, dy = F.gy - y, len = Math.hypot(dx, dy);
    var th = len < 0.5 ? (s > 0 ? 0 : Math.PI) : Math.atan2(dy, dx), mx = (F.ax + x) / 2, my = (F.gy + y) / 2;
    var go = "translate(" + px(mx) + "," + px(my) + ") rotate(" + th.toFixed(5) + "rad)";
    var ungo = "rotate(" + (-th).toFixed(5) + "rad) translate(" + px(-mx) + "," + px(-my) + ")";
    F.half1.style.transform = go + " translate(" + -S + "px," + -S / 2 + "px)";
    F.in1.style.transform = "translate(" + S + "px," + S / 2 + "px) " + ungo;
    F.half2.style.transform = go + " scaleX(-1) translate(0px," + -S / 2 + "px)";
    F.in2.style.transform = "translate(0px," + S / 2 + "px) " + ungo;
    // the bend: light and shade across the fold, wider as more of the page is lifted
    var up = Math.sin(Math.PI * Math.min(1, len / (2 * F.w))), roll = Math.min(len / 2, F.w * 0.34);
    var local = "translate(" + -F.lx + "px,0px) " + go;
    F.bShade.style.transform = local + " scale(" + (Math.max(1, roll) / 64).toFixed(4) + "," + S / 8 + ") translate(0px,-4px)";
    F.uShade.style.transform = local + " scale(" + (Math.max(1, roll * 0.8) / 64).toFixed(4) + "," + S / 8 + ") translate(0px,-4px)";
    F.uShade.style.opacity = F.drop.style.opacity = Math.min(1, up * 1.6).toFixed(3);
  }

  /* ---------- moving it ---------- */
  function frame(t) {
    if (!F) return;
    F.raf = F.X.win.requestAnimationFrame(frame);
    var w = F.tween;
    if (w) {
      if (!w.t0) w.t0 = t;
      var k = Math.min(1, (t - w.t0) / w.ms), e = w.soft ? (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)) : 1 - Math.pow(1 - k, 3);
      F.x = w.x + (w.tx - w.x) * e;
      F.y = w.y + (w.ty - w.y) * e - w.lift * Math.sin(Math.PI * e);
      draw();
      if (k === 1) end(w.ok);
      return;
    }
    var f = 1 - Math.pow(0.6, Math.min(4, (t - (F.last || t - 16)) / 16.7));
    F.last = t;
    if (Math.abs(F.tx - F.x) + Math.abs(F.ty - F.y) < 0.2) return;
    F.x += (F.tx - F.x) * f; F.y += (F.ty - F.y) * f;
    draw();
  }
  function far() { return 2 * F.hx - F.ax; }     /* where the held edge is once the page has turned */
  function tween(ok, ms, lift, soft) {
    F.tween = { x: F.x, y: F.y, tx: ok !== F.rev ? far() : F.ax, ty: F.gy, ms: ms, lift: lift, soft: soft, ok: ok };
  }
  function clear(f) {
    f.ranges.forEach(function (q) { q[0].delete(q[1]); });
    f.root.remove();
    f.X.clear();
  }
  var OLD = null;                                /* a finished turn, left up until the real page under it is painted */
  function sweep() { if (OLD) { var f = OLD; OLD = null; clear(f); } }
  function end(ok) {
    var f = F, win = f.X.win;
    win.cancelAnimationFrame(f.raf);
    F = null; OLD = f;
    f.X.done(ok);
    win.requestAnimationFrame(function () { win.requestAnimationFrame(function () { if (OLD === f) sweep(); }); });
  }

  function start(X, gx, gy) {
    stop();
    F = { X: X, S: 2 * (X.W + X.H), gx: gx, gy: gy, ranges: [], tween: null };
    try { build(); }
    catch (e) { var r = F.root; if (r) r.remove(); F = null; X.clear(); return false; }
    F.x = F.tx = F.rev ? far() : F.ax; F.y = F.ty = gy;
    draw();
    F.raf = X.win.requestAnimationFrame(frame);
    return true;
  }
  function move(x, y) {
    if (!F || F.tween) return;
    var d = Math.max(0, (F.gx - x) * F.X.dir), c = Math.min(1, d / CATCH);
    if (!d) x = F.gx;
    var from = F.rev ? far() : F.ax;
    F.tx = x + (from - F.gx) * (1 - c);
    if (F.rev) F.tx = from + (x - from) * c;
    var most = 0.6 * Math.abs(F.ax - F.tx) * c;
    F.ty = F.gy + Math.max(-most, Math.min(most, y - F.gy));
  }
  /* held at the edge, not moved yet: the edge lifts */
  function peek() {
    if (!F || F.tween) return;
    F.tx = F.x + (F.rev ? 1 : F.ax > F.hx ? -1 : 1) * Math.min(56, F.w * 0.08);
    F.ty = F.gy - 14;
  }
  function release(ok) {
    if (!F || F.tween) return;
    var left = Math.abs(F.x - (ok !== F.rev ? far() : F.ax)) / (2 * F.w);
    tween(ok, 160 + 380 * left, 0, false);
  }
  function auto(X) {
    var gy = X.H * 0.82;
    if (start(X, X.dir > 0 ? X.W : 0, gy)) { tween(true, 460, X.H * 0.1, true); return true; }
    return false;
  }
  /* finish at once: a turn already let go lands where it was going, one still held falls back */
  function stop() {
    if (F) end(!!(F.tween && F.tween.ok));
    sweep();
  }
  /* the book is being closed or laid out again */
  function drop() {
    if (F) { F.X.win.cancelAnimationFrame(F.raf); var f = F; F = null; clear(f); }
    sweep();
  }
  return { start: start, move: move, peek: peek, release: release, auto: auto, stop: stop, drop: drop,
           on: function () { return !!F; }, held: function () { return !!F && !F.tween; } };
})();
