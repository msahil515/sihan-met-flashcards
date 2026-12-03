/* The plate: a colour-vision test plate (the dot circle from every perception chapter) with a number hidden in it.
   Plate.draw(canvas, "4", { animate: true, label: "4 days to the DIMHANS entrance", theme: "night" })  (theme: force a palette)
   The figure dots are darker and warmer than the field, so the number reads by brightness too, not only by hue. */
(function () {
  "use strict";
  var PAL = {
    day: {
      field: ["#9fc1a0", "#b4cfa2", "#8bb398", "#a9c8b9", "#c2d6a6", "#93b88c", "#b7cbb4"],
      figure: ["#d9542f", "#e2703c", "#cf4a3e", "#e48246", "#d8603f", "#c7442b"]
    },
    night: {
      field: ["#2f5a4c", "#3a6a56", "#2b4f49", "#44705a", "#355e52", "#2e5440", "#3f6660"],
      figure: ["#ff8a5b", "#ffa368", "#f7745a", "#ffb077", "#f98b61", "#ff9a6e"]
    }
  };

  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h; }

  // Random circles packed into a disc of radius R, big ones first so the small ones fill the gaps
  function pack(R, rand) {
    var tiers = [[0.046, 80], [0.038, 180], [0.031, 360], [0.025, 700], [0.02, 1100], [0.016, 1700], [0.0125, 2600], [0.0095, 3200]];
    var gap = R * 0.007, maxR = R * 0.046 * 1.15, cell = 2 * maxR + gap, n = Math.ceil(2 * R / cell) + 1;
    var grid = new Array(n * n), dots = [];
    function key(x, y) { return Math.floor((y + R) / cell) * n + Math.floor((x + R) / cell); }
    function fits(x, y, r) {
      var cx = Math.floor((x + R) / cell), cy = Math.floor((y + R) / cell);
      for (var j = cy - 1; j <= cy + 1; j++) for (var i = cx - 1; i <= cx + 1; i++) {
        if (i < 0 || j < 0 || i >= n || j >= n) continue;
        var b = grid[j * n + i];
        if (!b) continue;
        for (var k = 0; k < b.length; k++) {
          var d = b[k], dx = d.x - x, dy = d.y - y, m = d.r + r + gap;
          if (dx * dx + dy * dy < m * m) return false;
        }
      }
      return true;
    }
    tiers.forEach(function (t) {
      for (var a = 0; a < t[1]; a++) {
        var r = R * t[0] * (0.85 + 0.3 * rand()), ang = rand() * 2 * Math.PI, dist = Math.sqrt(rand()) * (R - r - gap);
        var x = Math.cos(ang) * dist, y = Math.sin(ang) * dist;
        if (!fits(x, y, r)) continue;
        var d = { x: x, y: y, r: r }, kk = key(x, y);
        (grid[kk] || (grid[kk] = [])).push(d);
        dots.push(d);
      }
    });
    return dots;
  }

  // Stroke numerals, like the hand-drawn ones on real plates: even width, open counters, so they survive being dotted.
  // Each digit sits in a box 0.62 wide and 1 tall (y down).
  var DIGITS = {
    "0": function (g) { g.ellipse(0.31, 0.5, 0.29, 0.48, 0, 0, 2 * Math.PI); },
    "1": function (g) { g.moveTo(0.12, 0.2); g.lineTo(0.38, 0.02); g.lineTo(0.38, 1); },
    "2": function (g) { g.moveTo(0.04, 0.26); g.bezierCurveTo(0.06, 0.0, 0.58, -0.04, 0.57, 0.28); g.bezierCurveTo(0.56, 0.52, 0.2, 0.7, 0.03, 0.98); g.lineTo(0.6, 0.98); },
    "3": function (g) {
      g.moveTo(0.05, 0.14); g.bezierCurveTo(0.2, -0.05, 0.6, 0.0, 0.55, 0.25); g.bezierCurveTo(0.51, 0.44, 0.33, 0.47, 0.22, 0.47);
      g.bezierCurveTo(0.45, 0.47, 0.62, 0.58, 0.6, 0.74); g.bezierCurveTo(0.58, 1.02, 0.15, 1.05, 0.03, 0.86);
    },
    "4": function (g) { g.moveTo(0.46, 1); g.lineTo(0.46, 0.02); g.lineTo(0.02, 0.68); g.lineTo(0.62, 0.68); },
    "5": function (g) { g.moveTo(0.57, 0.02); g.lineTo(0.1, 0.02); g.lineTo(0.06, 0.45); g.bezierCurveTo(0.22, 0.34, 0.6, 0.34, 0.6, 0.68); g.bezierCurveTo(0.6, 1.02, 0.13, 1.05, 0.03, 0.86); },
    "6": function (g) { g.moveTo(0.53, 0.07); g.bezierCurveTo(0.2, -0.1, 0.01, 0.25, 0.03, 0.64); g.moveTo(0.6, 0.69); g.ellipse(0.31, 0.69, 0.29, 0.29, 0, 0, 2 * Math.PI); },
    "7": function (g) { g.moveTo(0.02, 0.02); g.lineTo(0.6, 0.02); g.lineTo(0.2, 1); },
    "8": function (g) { g.moveTo(0.55, 0.25); g.ellipse(0.31, 0.25, 0.24, 0.23, 0, 0, 2 * Math.PI); g.moveTo(0.6, 0.73); g.ellipse(0.31, 0.73, 0.29, 0.26, 0, 0, 2 * Math.PI); },
    "9": function (g) { g.moveTo(0.6, 0.31); g.ellipse(0.31, 0.31, 0.29, 0.29, 0, 0, 2 * Math.PI); g.moveTo(0.6, 0.31); g.bezierCurveTo(0.61, 0.75, 0.42, 1.08, 0.08, 0.93); }
  };

  // Alpha mask of the number, same size as the plate
  function mask(R, text) {
    var S = Math.ceil(2 * R), c = document.createElement("canvas");
    c.width = c.height = S;
    var g = c.getContext("2d");
    var n = text.length, H = R * (n <= 1 ? 1.12 : n === 2 ? 0.92 : 0.66), W = 0.62 * H, step = W + 0.3 * H;
    var x0 = R - (n * W + (n - 1) * 0.3 * H) / 2, y0 = R - H / 2;
    g.lineWidth = 0.17; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#000";
    for (var i = 0; i < n; i++) {
      var f = DIGITS[text[i]];
      if (!f) continue;
      g.setTransform(H, 0, 0, H, x0 + i * step, y0);
      g.beginPath(); f(g); g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    var data = g.getImageData(0, 0, S, S).data;
    return function (x, y) {
      var px = Math.round(x + R), py = Math.round(y + R);
      if (px < 0 || py < 0 || px >= S || py >= S) return false;
      return data[(py * S + px) * 4 + 3] > 128;
    };
  }

  var running = new WeakMap();

  function draw(canvas, text, opt) {
    opt = opt || {};
    var css = canvas.getBoundingClientRect().width || canvas.width;
    if (!css) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5), S = Math.round(css * dpr), R = S / 2;
    canvas.width = canvas.height = S;
    if (opt.label) { canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", opt.label); }
    var theme = opt.theme || (document.documentElement.getAttribute("data-theme") === "night" ? "night" : "day"), pal = PAL[theme];
    var rand = rng(hash(String(text) + "|" + (opt.seed || "")));
    var inFig = text ? mask(R, String(text)) : function () { return false; };
    var dots = pack(R, rand).map(function (d) {
      var s = 0, q = d.r * 0.55;
      [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]].forEach(function (o) { if (inFig(d.x + o[0], d.y + o[1])) s++; });
      return {
        x: d.x + R, y: d.y + R, r: d.r, fig: s >= 3,
        base: pal.field[Math.floor(rand() * pal.field.length)],
        col: pal.figure[Math.floor(rand() * pal.figure.length)],
        t0: (Math.hypot(d.x, d.y) / R) * 420 + rand() * 160, t1: 760 + rand() * 420
      };
    });
    var g = canvas.getContext("2d");
    function paint(t) {
      g.clearRect(0, 0, S, S);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i], k = t == null ? 1 : Math.min(1, Math.max(0, (t - d.t0) / 260));
        if (k <= 0) continue;
        var e = 1 - Math.pow(1 - k, 3);
        g.beginPath();
        g.arc(d.x, d.y, d.r * e, 0, 2 * Math.PI);
        if (d.fig) {
          var f = t == null ? 1 : Math.min(1, Math.max(0, (t - d.t1) / 380));
          g.fillStyle = d.base; g.fill();
          if (f > 0) { g.globalAlpha = f; g.fillStyle = d.col; g.fill(); g.globalAlpha = 1; }
        } else { g.fillStyle = d.base; g.fill(); }
      }
    }
    var prev = running.get(canvas);
    if (prev) cancelAnimationFrame(prev);
    var still = !opt.animate || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (still) { paint(null); return; }
    var start = null;
    (function frame(ts) {
      if (start == null) start = ts;
      var t = ts - start;
      paint(t);
      if (t < 1700) running.set(canvas, requestAnimationFrame(frame));
      else { running.delete(canvas); paint(null); }
    })(performance.now());
  }

  window.Plate = { draw: draw };

  // The little plate in the header, on every page
  function marks() { document.querySelectorAll(".brand canvas").forEach(function (c) { draw(c, "", { seed: "mark" }); }); }
  document.addEventListener("DOMContentLoaded", function () {
    marks();
    new MutationObserver(marks).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  });
})();
