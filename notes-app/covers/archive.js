/* The Notes app's covers: the archive shelves (the entrance-prep years). Kit: kit.js; helpers: live.js (Notes.h).
   Each shelf is a publisher's series: one layout, one palette family and one art language, with its own art per book.
   Books that are also in Textbooks wear that book's cover (o.alias); their siblings share its palette and art. */
(function () {
  "use strict";
  var N = window.Notes, L = N.L, h = N.h, hex = L.hex, mix = L.mix, SANS = N.SANS, SERIF = N.SERIF;
  var W = L.W, H = L.H, X0 = L.X0, X1 = L.X1, TAU = h.TAU, circle = h.circle, line = h.line, rr = h.rr;
  function poly(ctx, pts, close) { L.poly(ctx, pts, close); }
  function label(ctx, str, x, y, size, color, weight, family, align, track) {
    L.setFont(ctx, weight || 700, size, family || SANS); ctx.fillStyle = color; ctx.textAlign = align || "center"; ctx.letterSpacing = (track || 0) + "px";
    ctx.textBaseline = "middle"; ctx.fillText(str, x + (track && align !== "left" ? track / 2 : 0), y); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.letterSpacing = "0px";
  }
  // a printed card with a soft shadow
  function card(ctx, x, y, w, hh, r, fill) {
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; ctx.fillStyle = fill; rr(ctx, x, y, w, hh, r); ctx.fill(); ctx.restore();
  }
  // an arrow head at (x, y) pointing along angle a
  function head(ctx, x, y, a, s) {
    poly(ctx, [[x + Math.cos(a + 2.5) * s, y + Math.sin(a + 2.5) * s], [x, y], [x + Math.cos(a - 2.5) * s, y + Math.sin(a - 2.5) * s]], false); ctx.stroke();
  }

  // ======================= 1. The Final Exam Textbook: one series, five parts =======================
  // Pictograms in a 100 x 100 box centred on 0,0. k.ink = line colour, k.bg = the tile (for knock-outs).
  var IC = {
    mind: function (c, k) {   // a head with a spiral: psychology itself
      poly(c, L.head(-40, -52, 80, false), false); c.stroke();
      c.beginPath(); for (var a = 0; a < 5.6; a += 0.1) c[a ? "lineTo" : "moveTo"](-3 + Math.cos(a * 2.1) * a * 3.3, -17 + Math.sin(a * 2.1) * a * 3.3); c.stroke();
    },
    gauge: function (c, k) {   // measuring
      c.beginPath(); c.arc(0, 20, 46, Math.PI, TAU); c.stroke(); line(c, -46, 20, 46, 20);
      for (var i = 0; i <= 8; i++) { var a = Math.PI + i / 8 * Math.PI; line(c, Math.cos(a) * (i % 2 ? 36 : 30), 20 + Math.sin(a) * (i % 2 ? 36 : 30), Math.cos(a) * 41, 20 + Math.sin(a) * 41); }
      var n = Math.PI * 1.72; c.lineWidth *= 1.3; line(c, 0, 20, Math.cos(n) * 34, 20 + Math.sin(n) * 34);
      circle(c, 0, 20, 8); c.fill();
    },
    people: function (c, k) {   // a group
      [[-30, 6, 0.82], [30, 6, 0.82], [0, 0, 1]].forEach(function (p, i) {
        c.save(); c.translate(p[0], p[1]); c.scale(p[2], p[2]); c.fillStyle = i < 2 ? k.bg : k.ink;
        circle(c, 0, -20, 14); c.fill(); c.stroke();
        c.beginPath(); c.arc(0, 40, 30, Math.PI, TAU); c.closePath(); c.fill(); c.stroke(); c.restore();
      });
    },
    iceberg: function (c, k) {   // id, ego, superego
      c.fillStyle = k.soft; poly(c, [[-28, -4], [-46, 18], [-34, 44], [8, 50], [42, 30], [30, -4]], true); c.fill();
      c.fillStyle = k.ink; poly(c, [[-28, -4], [-12, -30], [-2, -22], [8, -46], [22, -16], [30, -4]], true); c.fill();
      c.beginPath(); for (var x = -50; x <= 50; x += 2) c[x === -50 ? "lineTo" : "lineTo"](x, -4 + Math.sin(x * 0.4) * 2.5); c.stroke();
    },
    neuron: function (c, k) {
      var sx = -22, sy = -14;
      [-2.45, -1.65, -0.95, 2.55, 3.1].forEach(function (a) {
        var ex = sx + Math.cos(a) * 24, ey = sy + Math.sin(a) * 24; line(c, sx, sy, ex, ey);
        line(c, ex, ey, ex + Math.cos(a - 0.6) * 11, ey + Math.sin(a - 0.6) * 11); line(c, ex, ey, ex + Math.cos(a + 0.6) * 11, ey + Math.sin(a + 0.6) * 11);
      });
      circle(c, sx, sy, 12); c.fill(); line(c, sx, sy, 32, 32);
      var ang = Math.atan2(46, 54);
      for (var i = 0; i < 3; i++) { var t = 0.36 + i * 0.2; c.save(); c.translate(sx + 54 * t, sy + 46 * t); c.rotate(ang); rr(c, -7, -5.5, 14, 11, 5); c.fill(); c.restore(); }
      [-0.5, 0.6, 1.6].forEach(function (a) { line(c, 32, 32, 32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13); circle(c, 32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14, 3.5); c.fill(); });
    },
    growth: function (c, k) {   // the lifespan
      [[-32, 46], [-1, 68], [32, 92]].forEach(function (f) {
        var t = f[1], r = t * 0.13, x = f[0], base = 46;
        circle(c, x, base - t + r, r); c.fill();
        rr(c, x - t * 0.17, base - t + r * 2 + 3, t * 0.34, t - r * 2 - 3, [t * 0.13, t * 0.13, 2, 2]); c.fill();
      });
    },
    chairs: function (c, k) {   // two armchairs facing: the clinic
      [-1, 1].forEach(function (s) {
        c.save(); c.scale(s, 1);
        rr(c, -50, -32, 15, 64, 7); c.fill(); rr(c, -50, 6, 42, 20, 7); c.fill(); rr(c, -46, -8, 34, 11, 5.5); c.fill();
        rr(c, -47, 24, 7, 14, 2); c.fill(); rr(c, -16, 24, 7, 14, 2); c.fill(); c.restore();
      });
    },
    storm: function (c, k) {   // disorder
      [[-22, -4, 17], [4, -16, 23], [28, -2, 16]].forEach(function (b) { circle(c, b[0], b[1], b[2]); c.fill(); });
      rr(c, -39, -4, 83, 18, 9); c.fill();
      var bolt = [[2, 6], [-14, 30], [-2, 30], [-10, 52], [18, 20], [5, 20], [13, 6]];
      c.save(); c.strokeStyle = k.bg; c.lineWidth = 5; poly(c, bolt, true); c.stroke(); c.restore(); poly(c, bolt, true); c.fill();
    },
    flask: function (c, k) {   // research
      var b = [[-10, -44], [-10, -14], [-38, 40], [38, 40], [10, -14], [10, -44]];
      c.save(); poly(c, b, true); c.clip(); c.fillRect(-50, 12, 100, 40); c.restore();
      poly(c, b, true); c.stroke(); line(c, -17, -44, 17, -44);
      [[-6, -2, 4.5], [6, -18, 3.5], [-2, -32, 2.5]].forEach(function (q) { circle(c, q[0], q[1], q[2]); c.fill(); });
    },
    metronome: function (c, k) {   // Wundt's lab: timing the mind
      poly(c, [[-30, 44], [30, 44], [14, -44], [-14, -44]], true); c.stroke(); line(c, -38, 44, 38, 44);
      c.save(); c.setLineDash([3, 8]); c.lineWidth *= 0.6; c.beginPath(); c.arc(0, 30, 74, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); c.stroke(); c.restore();
      c.save(); c.translate(0, 30); c.rotate(0.42); line(c, 0, 0, 0, -78); rr(c, -8, -58, 16, 12, 3); c.fill(); c.restore();
      circle(c, 0, 30, 5); c.fill();
    },
    tree: function (c, k) {   // the schools, branching
      var root = [0, 42], mid = [[-34, 6], [0, 0], [34, 6]], top = [[-44, -36], [-20, -40], [10, -38], [40, -34]];
      function link(a, b) { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], a[1], b[0], b[1]); c.stroke(); }
      mid.forEach(function (m) { link(root, m); }); link(mid[0], top[0]); link(mid[0], top[1]); link(mid[1], top[2]); link(mid[2], top[3]);
      [root].concat(mid, top).forEach(function (p, i) { circle(c, p[0], p[1], i ? 7.5 : 10); c.fill(); });
    },
    sigmoid: function (c, k) {   // threshold: the psychometric function
      line(c, -44, -46, -44, 44); line(c, -44, 44, 48, 44);
      c.beginPath(); for (var x = -44; x <= 48; x += 2) c[x === -44 ? "moveTo" : "lineTo"](x, 44 - 84 / (1 + Math.exp(-(x - 2) / 8))); c.stroke();
      c.save(); c.setLineDash([5, 7]); c.lineWidth *= 0.6; line(c, -44, 2, 2, 2); line(c, 2, 2, 2, 44); c.restore();
      circle(c, 2, 2, 6.5); c.fill();
    },
    illusion: function (c, k) {   // Muller-Lyer: the same two lines
      [[-20, 14], [24, -14]].forEach(function (r) {
        var y = r[0], d = r[1]; line(c, -30, y, 30, y);
        [-30, 30].forEach(function (x) { var s = x < 0 ? 1 : -1; line(c, x, y, x + s * d, y - 14); line(c, x, y, x + s * d, y + 14); });
      });
    },
    moon: function (c, k) {   // sleep and dreams
      circle(c, -8, 8, 36); c.fill(); c.fillStyle = k.bg; circle(c, 12, -6, 31); c.fill(); c.fillStyle = k.ink;
      label(c, "Z", 20, -22, 24, k.ink, 800); label(c, "Z", 35, -38, 17, k.ink, 800); label(c, "Z", 45, -50, 12, k.ink, 800);
    },
    bell: function (c, k) {   // Pavlov
      c.beginPath(); c.moveTo(-32, 22); c.bezierCurveTo(-28, 10, -30, -32, 0, -32); c.bezierCurveTo(30, -32, 28, 10, 32, 22); c.closePath(); c.fill();
      rr(c, -40, 20, 80, 9, 4.5); c.fill(); circle(c, 0, 37, 7); c.fill();
      c.beginPath(); c.arc(0, -37, 6, 0, TAU); c.stroke();
      [[-0.55, 0.15], [Math.PI - 0.15, Math.PI + 0.55]].forEach(function (a) { [44, 54].forEach(function (r) { c.beginPath(); c.arc(0, -2, r, a[0], a[1]); c.stroke(); }); });
    },
    stores: function (c, k) {   // memory: storage and retrieval, a card index
      c.save(); c.translate(-6, -8); c.rotate(-0.12); rr(c, -14, -40, 30, 34, 3); c.fill(); c.restore();
      c.save(); c.translate(10, -10); c.rotate(0.1); rr(c, -14, -36, 30, 30, 3); c.fill(); c.fillStyle = k.bg; rr(c, -9, -30, 20, 4, 2); c.fill(); c.restore();
      rr(c, -36, -26, 72, 72, 6); c.fillStyle = k.bg; c.fill(); c.stroke(); c.fillStyle = k.ink;
      for (var i = 0; i < 3; i++) { var y = -18 + i * 22; rr(c, -28, y, 56, 16, 3); c.stroke(); rr(c, -9, y + 6, 18, 5, 2.5); c.fill(); }
    },
    bulb: function (c, k) {   // thinking
      c.beginPath(); c.arc(0, -12, 28, Math.PI * 0.78, Math.PI * 2.22); c.lineTo(11, 22); c.lineTo(-11, 22); c.closePath(); c.stroke();
      line(c, -11, 30, 11, 30); line(c, -8, 38, 8, 38);
      c.save(); c.lineWidth *= 0.6; poly(c, [[-7, 22], [-7, -6], [-3.5, -14], [0, -6], [3.5, -14], [7, -6], [7, 22]], false); c.stroke(); c.restore();
      for (var i = 0; i < 7; i++) { var a = Math.PI * (0.95 + i * 0.183); line(c, Math.cos(a) * 37, -12 + Math.sin(a) * 37, Math.cos(a) * 46, -12 + Math.sin(a) * 46); }
    },
    kohs: function (c, k) {   // Kohs blocks: intelligence by design
      var P = [["br", "1", "bl"], ["1", "0", "1"], ["tr", "1", "tl"]], s = 28, g = 3, o = -(3 * s + 2 * g) / 2;
      c.save(); c.lineWidth *= 0.55;
      P.forEach(function (row, r) {
        row.forEach(function (t, q) {
          var x = o + q * (s + g), y = o + r * (s + g), TL = [x, y], TR = [x + s, y], BR = [x + s, y + s], BL = [x, y + s];
          if (t === "1") { c.fillRect(x, y, s, s); return; }
          var tri = { br: [TR, BR, BL], bl: [TL, BR, BL], tr: [TL, TR, BR], tl: [TL, TR, BL] }[t];
          if (tri) { poly(c, tri, true); c.fill(); }
          c.strokeRect(x, y, s, s);
        });
      });
      c.restore();
    },
    pyramid: function (c, k) {   // Maslow
      var t = 0.24; poly(c, [[0, -46], [-48 * t, -46 + 88 * t], [48 * t, -46 + 88 * t]], true); c.fill();
      poly(c, [[0, -46], [48, 42], [-48, 42]], true); c.stroke();
      for (var i = 2; i < 5; i++) { var f = i * 0.24; if (f < 1) line(c, -48 * f, -46 + 88 * f, 48 * f, -46 + 88 * f); }
    },
    faces: function (c, k) {   // emotion
      c.fillStyle = k.bg; circle(c, 20, 8, 27); c.fill(); c.stroke(); c.fillStyle = k.ink;
      circle(c, 12, 2, 3.5); c.fill(); circle(c, 29, 2, 3.5); c.fill(); c.beginPath(); c.arc(20, 30, 11, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
      circle(c, -20, -10, 27); c.fill(); c.fillStyle = k.bg; circle(c, -29, -16, 3.8); c.fill(); circle(c, -11, -16, 3.8); c.fill();
      c.strokeStyle = k.bg; c.beginPath(); c.arc(-20, -8, 12, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); c.strokeStyle = k.ink; c.fillStyle = k.ink;
    },
    scales: function (c, k) {   // ethics and the law
      line(c, 0, -38, 0, 38); line(c, -20, 40, 20, 40); line(c, -38, -28, 38, -28); circle(c, 0, -40, 5); c.fill();
      [-34, 34].forEach(function (x) { c.save(); c.lineWidth *= 0.6; line(c, x, -28, x - 13, 6); line(c, x, -28, x + 13, 6); c.restore(); c.beginPath(); c.arc(x, 6, 15, 0, Math.PI); c.closePath(); c.fill(); });
    },
    clipboard: function (c, k) {   // the interview and the MSE
      rr(c, -32, -40, 64, 88, 8); c.stroke(); rr(c, -14, -48, 28, 14, 4); c.fill();
      for (var i = 0; i < 3; i++) {
        var y = -14 + i * 22; c.save(); c.lineWidth *= 0.7; rr(c, -21, y - 7, 14, 14, 3); c.stroke(); line(c, 1, y, 22, y); c.restore();
        if (i < 2) { poly(c, [[-19, y], [-14, y + 5], [-4, y - 9]], false); c.stroke(); }
      }
    },
    couch: function (c, k) {   // the analyst's couch
      rr(c, -48, 4, 96, 17, 7); c.fill();
      c.beginPath(); c.moveTo(-48, 12); c.quadraticCurveTo(-52, -26, -30, -28); c.quadraticCurveTo(-24, -10, -20, 6); c.closePath(); c.fill();
      rr(c, -42, 20, 6, 18, 2); c.fill(); rr(c, 36, 20, 6, 18, 2); c.fill();
    },
    stairs: function (c, k) {   // the fear hierarchy, step by step
      var pts = [[-46, 44]]; for (var i = 0; i < 5; i++) { pts.push([-46 + i * 18, 44 - (i + 1) * 15]); pts.push([-46 + (i + 1) * 18, 44 - (i + 1) * 15]); }
      pts.push([44, 44]); poly(c, pts, true); c.fill();
      line(c, 36, -31, 36, -52); poly(c, [[36, -52], [50, -46], [36, -40]], true); c.fill();
    },
    cbt: function (c, k) {   // thoughts, feelings, behaviour
      var v = [[0, -32], [36, 30], [-36, 30]];
      for (var i = 0; i < 3; i++) {
        var a = v[i], b = v[(i + 1) % 3], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), d = 20;
        var p = [a[0] + Math.cos(ang) * d, a[1] + Math.sin(ang) * d], q = [b[0] - Math.cos(ang) * (d + 2), b[1] - Math.sin(ang) * (d + 2)];
        line(c, p[0], p[1], q[0], q[1]); head(c, q[0], q[1], ang, 8);
      }
      ["T", "F", "B"].forEach(function (t, i) { circle(c, v[i][0], v[i][1], 15); c.fill(); label(c, t, v[i][0], v[i][1] + 1, 17, k.bg, 800); });
    },
    sprout: function (c, k) {   // growth: the humanistic therapies
      c.beginPath(); c.moveTo(0, 40); c.quadraticCurveTo(-6, 10, 0, -14); c.stroke();
      function leaf(x, y, len, a) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0); c.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0); c.fill(); c.restore(); }
      leaf(-2, -2, 38, Math.PI + 0.55); leaf(0, -14, 42, -0.6);
      c.beginPath(); c.ellipse(0, 46, 42, 9, 0, Math.PI, TAU); c.stroke();
    },
    genogram: function (c, k) {   // the family as a system
      c.strokeRect(-42, -44, 24, 24); circle(c, 30, -32, 12); c.stroke();
      line(c, -30, -20, -30, -6); line(c, 30, -20, 30, -6); line(c, -30, -6, 30, -6); line(c, 0, -6, 0, 8); line(c, -30, 8, 30, 8);
      line(c, -30, 8, -30, 20); line(c, 0, 8, 0, 20); line(c, 30, 8, 30, 20);
      c.strokeRect(-42, 20, 24, 24); circle(c, 0, 32, 12); c.fill(); circle(c, 30, 32, 12); c.stroke();
    },
    pie: function (c, k) {   // Lambert's pie: what makes therapy work
      var a = -Math.PI / 2;
      [0.4, 0.3, 0.15, 0.15].forEach(function (p, i) {
        var b = a + p * TAU, m = (a + b) / 2, off = i === 1 ? 7 : 0, ox = Math.cos(m) * off, oy = Math.sin(m) * off;
        c.beginPath(); c.moveTo(ox, oy); c.arc(ox, oy, 42, a, b); c.closePath(); if (i === 1) c.fill(); else c.stroke(); a = b;
      });
    },
    heart: function (c, k) {   // health and the body
      var ecg = [[-50, 4], [-18, 4], [-10, -14], [-2, 20], [8, -30], [14, 10], [20, 4], [50, 4]];
      function shape() { c.beginPath(); c.moveTo(0, 42); c.bezierCurveTo(-64, 0, -38, -52, 0, -22); c.bezierCurveTo(38, -52, 64, 0, 0, 42); c.closePath(); }
      poly(c, ecg, false); c.stroke(); shape(); c.fill();
      c.save(); shape(); c.clip(); c.strokeStyle = k.bg; poly(c, ecg, false); c.stroke(); c.restore();
    },
    blocks: function (c, k) {   // play: working with children
      [[-46, 0, "A", 1], [2, 0, "B", 0], [-22, -46, "C", 0]].forEach(function (b) {
        rr(c, b[0], b[1], 44, 44, 6); if (b[3]) c.fill(); else c.stroke();
        label(c, b[2], b[0] + 22, b[1] + 24, 28, b[3] ? k.bg : k.ink, 800);
      });
    },
    tails: function (c, k) {   // abnormal: the tails of the curve
      var f = function (x) { return 40 - 78 * Math.exp(-x * x / 800); };
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 30, 40); for (var x = 30; x <= 50; x++) c.lineTo(s * x, f(x)); c.lineTo(s * 50, 40); c.closePath(); c.fill(); });
      c.beginPath(); for (var x = -50; x <= 50; x += 2) c[x === -50 ? "moveTo" : "lineTo"](x, f(x)); c.stroke(); line(c, -50, 40, 50, 40);
      c.save(); c.setLineDash([4, 6]); c.lineWidth *= 0.6; line(c, -30, 40, -30, -40); line(c, 30, 40, 30, -40); c.restore();
    },
    magnifier: function (c, k) {   // descriptive psychopathology: looking closely
      circle(c, -10, -10, 30); c.stroke(); c.save(); c.lineWidth *= 2.2; line(c, 12, 12, 40, 40); c.restore();
      c.beginPath(); c.moveTo(-30, -10); c.quadraticCurveTo(-10, -27, 10, -10); c.quadraticCurveTo(-10, 7, -30, -10); c.stroke();
      circle(c, -10, -10, 6.5); c.fill();
    },
    nodes: function (c, k) {   // a developing brain's wiring
      var p = [[-38, 30], [-30, -14], [-4, 8], [-2, -38], [24, -6], [40, 28], [36, -34], [6, 38]];
      [[0, 1], [1, 2], [2, 4], [1, 3], [4, 6], [4, 5], [2, 7]].forEach(function (e) { line(c, p[e[0]][0], p[e[0]][1], p[e[1]][0], p[e[1]][1]); });
      c.save(); c.setLineDash([3, 7]); [[3, 6], [5, 7], [0, 7]].forEach(function (e) { line(c, p[e[0]][0], p[e[0]][1], p[e[1]][0], p[e[1]][1]); }); c.restore();
      p.forEach(function (q, i) { circle(c, q[0], q[1], i === 2 ? 10 : 7); if (i % 3 === 2 && i !== 2) { c.fillStyle = k.bg; c.fill(); c.stroke(); c.fillStyle = k.ink; } else c.fill(); });
    },
    split: function (c, k) {   // psychosis: a self in pieces
      var pts = L.head(-40, -52, 80, false), cuts = [-52, -28, -6, 16, 36, 60], dx = [0, 9, -7, 11, -4];
      for (var i = 0; i < 5; i++) { c.save(); c.beginPath(); c.rect(-70, cuts[i] + 2, 140, cuts[i + 1] - cuts[i] - 4); c.clip(); c.translate(dx[i], 0); poly(c, pts, true); c.fill(); c.restore(); }
    },
    wave: function (c, k) {   // mood: up and down
      c.save(); c.lineWidth *= 1.2; c.beginPath(); for (var x = -50; x <= 50; x += 2) c[x === -50 ? "moveTo" : "lineTo"](x, -32 * Math.sin((x + 50) / 100 * 3 * Math.PI)); c.stroke(); c.restore();
      circle(c, -33.3, -32, 8); c.fill(); circle(c, 33.3, -32, 8); c.fill(); c.fillStyle = k.bg; circle(c, 0, 32, 8); c.fill(); c.stroke(); c.fillStyle = k.ink;
    },
    spider: function (c, k) {   // phobia
      line(c, 0, -52, 0, -16);
      for (var i = 0; i < 4; i++) [-1, 1].forEach(function (s) { var y0 = -6 + i * 7; poly(c, [[s * 6, y0], [s * 26, y0 - 20 + i * 9], [s * 42, y0 + 2 + i * 10]], false); c.stroke(); });
      c.beginPath(); c.ellipse(0, 10, 14, 18, 0, 0, TAU); c.fill(); circle(c, 0, -14, 9); c.fill();
    },
    ghost: function (c, k) {   // dissociation: a self beside the self
      function fig(x, y) { circle(c, x, y - 32, 12); rr(c, x - 17, y - 15, 34, 56, [15, 15, 4, 4]); }
      c.save(); c.setLineDash([6, 6]); c.lineWidth *= 0.8; fig(16, -6); c.stroke(); circle(c, 16, -38, 12); c.stroke(); c.restore();
      fig(-12, 6); c.fill(); circle(c, -12, -26, 12); c.fill();
    },
    plate: function (c, k) {   // eating
      circle(c, 0, 0, 30); c.stroke(); c.save(); c.lineWidth *= 0.6; circle(c, 0, 0, 20); c.stroke(); c.restore();
      line(c, -44, -18, -44, 40); [-50, -44, -38].forEach(function (x) { c.save(); c.lineWidth *= 0.6; line(c, x, -40, x, -20); c.restore(); });
      c.beginPath(); c.moveTo(-51, -22); c.quadraticCurveTo(-44, -12, -37, -22); c.stroke();
      c.beginPath(); c.moveTo(41, 40); c.lineTo(41, -40); c.quadraticCurveTo(55, -24, 49, 2); c.lineTo(45, 2); c.lineTo(45, 40); c.closePath(); c.fill();
    },
    gender: function (c, k) {   // sex and gender
      circle(c, -8, 0, 22); c.stroke(); line(c, 8, -16, 36, -44); poly(c, [[18, -44], [36, -44], [36, -26]], false); c.stroke();
      line(c, -8, 22, -8, 48); line(c, -20, 36, 4, 36);
    },
    bottle: function (c, k) {   // substances
      var b = [[-38, 44], [-38, -4], [-28, -16], [-28, -34], [-18, -34], [-18, -16], [-8, -4], [-8, 44]];
      c.save(); poly(c, b, true); c.clip(); c.fillRect(-40, 12, 34, 40); c.restore(); poly(c, b, true); c.stroke(); rr(c, -30, -44, 14, 9, 2); c.fill();
      c.save(); c.translate(26, 8); c.rotate(-0.75); rr(c, -24, -10, 48, 20, 10); c.stroke(); c.beginPath(); c.roundRect(0, -10, 24, 20, [0, 10, 10, 0]); c.fill(); c.restore();
    },
    mask: function (c, k) {   // personality disorder: the cracked mask
      function m() { c.beginPath(); c.moveTo(-40, -34); c.quadraticCurveTo(0, -50, 40, -34); c.quadraticCurveTo(46, 22, 0, 48); c.quadraticCurveTo(-46, 22, -40, -34); c.closePath(); }
      m(); c.fill(); c.fillStyle = k.bg;
      [-1, 1].forEach(function (s) { c.beginPath(); c.ellipse(s * 17, -12, 11, 6, s * 0.18, 0, TAU); c.fill(); });
      c.beginPath(); c.ellipse(0, 22, 12, 4, 0, 0, TAU); c.fill();
      c.strokeStyle = k.bg; c.lineWidth *= 0.7; poly(c, [[6, -46], [-3, -28], [7, -6], [-5, 8], [5, 30], [-1, 50]], false); c.stroke();
      c.strokeStyle = k.ink; c.fillStyle = k.ink;
    },
    target: function (c, k) {   // reliability: the hits land together
      [44, 30, 16].forEach(function (r) { circle(c, 0, 0, r); c.stroke(); });
      c.save(); c.strokeStyle = k.bg; c.lineWidth = 2.5;
      [[-7, -5], [6, -8], [8, 6], [-4, 8], [1, 0]].forEach(function (q) { circle(c, q[0], q[1], 5.5); c.fill(); c.stroke(); }); c.restore();
    },
    inkblot: function (c, k) { h.inkblot(c, L.rng(11), 0, 2, 38, k.ink); },
    trails: function (c, k) {   // Trail Making: neuropsychology
      var p = [[-30, 32], [-38, -8], [-12, -36], [8, -6], [34, -32], [38, 14], [12, 38], [-12, 10]];
      poly(c, p, false); c.stroke();
      p.forEach(function (q, i) { c.fillStyle = k.bg; circle(c, q[0], q[1], 11); c.fill(); c.save(); c.lineWidth *= 0.6; c.stroke(); c.restore(); label(c, String(i + 1), q[0], q[1] + 1, 13, k.ink, 800); });
      c.fillStyle = k.ink;
    }
  };
  function icon(ctx, name, cx, cy, size, ink, bg) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(size / 100, size / 100);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    IC[name](ctx, { ink: ink, bg: bg, soft: mix(bg, ink, 0.32) }); ctx.restore();
  }

  var CREAM = "#f5efe6";
  var SEC = {
    book: { c: "#ff7b47", part: "Chapter", name: "The one-volume edition", extra: [] },
    general: { c: "#f6b93f", part: "General", name: "General Psychology", extra: [] },
    clinical: { c: "#45c9a6", part: "Clinical", name: "Clinical Psychology", extra: [] },
    disorders: { c: "#ff6178", part: "Disorders", name: "Psychiatric Disorders", extra: [] },
    assessment: { c: "#86a9ff", part: "Assessment", name: "Psychological Assessment", extra: ["gauge", "kohs", "clipboard"] }
  };
  // a 3 x 3 grid of tiles as on the Textbooks cover; this chapter's tile is lit, 2 x 2, with its pictogram
  function finalCover(ctx, R, o) {
    var s = SEC[o.sec], board = mix("#241a14", s.c, 0.06), tile = mix(board, "#ffffff", 0.07);
    L.fillBg(ctx, board, "#050403", 420, 760);
    L.caps(ctx, "The Final Exam Textbook  ·  " + s.part + " " + o.n, { x: X0, y: 112, w: X1 - X0, weight: 700, max: 21, min: 12, family: SANS, color: s.c, track: 0.26, lines: 1 });
    var y = L.text(ctx, o.title, { x: X0, y: 202, w: X1 - X0, weight: 800, max: 86, min: 40, family: SANS, color: CREAM, lines: 3, lh: 0.98, track: -0.03 });
    if (o.sub) y = L.text(ctx, o.sub, { x: X0, y: y + 40, w: X1 - X0, weight: 500, max: 28, min: 20, family: SANS, color: hex(CREAM, 0.7), lines: 2, lh: 1.2 });
    var gap = 22, top = y + 46, bottom = 1086, sz = Math.min(176, (bottom - top - 2 * gap) / 3), gw = 3 * sz + 2 * gap;
    var gx = (X0 + X1) / 2 - gw / 2, gy = top + (bottom - top - gw) / 2, pos = o.n % 4, hc = pos % 2, hr = pos >> 1;
    var list = o.list.concat(s.extra), at = list.indexOf(o.icon), others = [];
    for (var j = 1; others.length < 5; j++) { var nm = list[(at + j) % list.length]; if (nm !== o.icon) others.push(nm); }
    var n = 0;
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
      if (r >= hr && r <= hr + 1 && c >= hc && c <= hc + 1) continue;
      var x = gx + c * (sz + gap), yy = gy + r * (sz + gap);
      ctx.fillStyle = tile; rr(ctx, x, yy, sz, sz, sz * 0.13); ctx.fill();
      icon(ctx, others[n], x + sz / 2, yy + sz / 2, sz * 0.56, mix(tile, n % 2 ? s.c : CREAM, 0.6), tile); n++;
    }
    var hs = 2 * sz + gap, hx = gx + hc * (sz + gap), hy = gy + hr * (sz + gap);
    L.glowDot(ctx, hx + hs / 2, hy + hs / 2, hs * 0.85, s.c, 0.3);
    ctx.fillStyle = s.c; rr(ctx, hx, hy, hs, hs, sz * 0.16); ctx.fill();
    icon(ctx, o.icon, hx + hs / 2, hy + hs / 2 + 4, hs * 0.6, "#1a0d05", s.c);
    L.text(ctx, (o.n < 10 ? "0" : "") + o.n, { x: hx + 22, y: hy + 50, w: 120, weight: 800, max: 36, family: SANS, color: hex("#1a0d05", 0.5), lines: 1 });
    L.text(ctx, s.name + "  ·  chapter " + o.n, { x: X0, y: 1130, w: X1 - X0, weight: 500, max: 24, min: 16, family: SANS, color: hex(CREAM, 0.6), lines: 1 });
    L.imprint(ctx, X0, 1170, hex(CREAM, 0.42));
  }
  [["book", [
    ["General Psychology", "From the first schools to emotion and stress", "mind"],
    ["Psychological Assessment", "Building tests, reliability, validity and norms", "gauge"],
    ["Social Psychology", "Social cognition, attitudes, prejudice and groups", "people"],
    ["Personality", "From Freud's ego to the traits", "iceberg"],
    ["Physiological Psychology", "Neurons, the brain, drugs and genes", "neuron"],
    ["Developmental Psychology", "Across the whole lifespan", "growth"],
    ["Clinical Psychology", "The interview, the MSE and every therapy", "chairs"],
    ["Psychiatric Disorders", "Signs, symptoms and every family of disorder", "storm"],
    ["Research Methodology", "Hypotheses, sampling and research designs", "flask"]]],
   ["general", [
    ["Psychology as a Science", "Roots, founders and the first schools", "metronome"],
    ["Schools and Systems", "Behaviourism to the cognitive revolution, and Indian psychology", "tree"],
    ["Sensation and Psychophysics", "Thresholds, the psychophysical laws and the senses", "sigmoid"],
    ["Perception", "Organising and interpreting the world", "illusion"],
    ["Attention and Consciousness", "Selective attention, sleep, dreams and hypnosis", "moon"],
    ["Learning", "Conditioning, cognition and observation", "bell"],
    ["Memory", "Encoding, storage, retrieval and forgetting", "stores"],
    ["Thinking and Language", "Problem solving, reasoning, decisions and creativity", "bulb"],
    ["Intelligence", "Theories, measurement, heredity and environment", "kohs"],
    ["Motivation", "Why we do what we do", "pyramid"],
    ["Emotion and Stress", "The theories, the emotional brain and coping", "faces"]]],
   ["clinical", [
    ["The Profession", "History, models and ethics of clinical psychology", "scales"],
    ["The Clinical Interview", "The mental status examination and case formulation", "clipboard"],
    ["Psychodynamic Therapies", "And their descendants", "couch"],
    ["Behaviour Therapy", "Desensitisation, exposure and operant methods", "stairs"],
    ["CBT and the Third Wave", "Ellis, Beck and the cognitive therapies", "cbt"],
    ["Humanistic Therapies", "Existential, experiential and the brief approaches", "sprout"],
    ["Family, Couples and Group Therapy", "", "genogram"],
    ["Does Therapy Work?", "Research, common factors and the relationship", "pie"],
    ["Health and Community", "Health psychology, crisis work and rehabilitation", "heart"],
    ["Children and Older Adults", "And the special settings", "blocks"]]],
   ["disorders", [
    ["Abnormality", "What counts as disorder, its causes and the classification", "tails"],
    ["Signs and Symptoms", "Descriptive psychopathology", "magnifier"],
    ["Neuro- developmental Disorders", "", "nodes"],
    ["Schizophrenia", "And the other psychotic disorders", "split"],
    ["Depression and Bipolar", "The mood disorders, and suicide", "wave"],
    ["Anxiety and OCD", "Panic, phobias, worry and the obsessive-compulsive family", "spider"],
    ["Trauma and Dissociation", "And the somatic symptom disorders", "ghost"],
    ["Eating, Elimination and Sleep", "", "plate"],
    ["Sexuality and Gender", "Sexual dysfunctions, paraphilic disorders, gender dysphoria", "gender"],
    ["Addiction and Neurocognitive Disorders", "", "bottle"],
    ["Personality Disorders", "And the conduct and impulse-control disorders", "mask"]]],
   ["assessment", [
    [3, "Reliability", "Consistency and the standard error of measurement", "target"],
    [10, "Projective Techniques", "Inkblots, pictures, words and drawings", "inkblot"],
    [11, "Neuro- psychological Assessment", "The batteries and the clinical rating scales", "trails"]]]
  ].forEach(function (part) {
    var sec = part[0], books = part[1], list = books.map(function (b) { return b[b.length - 1]; });
    books.forEach(function (b, i) {
      var n = typeof b[0] === "number" ? b.shift() : i + 1, slug = "final-" + sec + "-" + (n < 10 ? "0" : "") + n;
      if (sec === "book") slug = "final-book-0" + n;
      N.add(slug, { draw: finalCover, sec: sec, n: n, title: b[0], sub: b[1], icon: b[2], list: list });
    });
  });

  // ======================= 2. Psycho Didi: her notebook, one per subject =======================
  // marker doodles in a 440 x 420 box centred on 0,0; sk(fn) draws a path twice, a hair apart, like a felt pen
  var DOODLE = {
    hourglass: function (c, R, o, sk) {   // history
      sk(function () { c.moveTo(-125, -200); c.lineTo(125, -200); c.moveTo(-125, 200); c.lineTo(125, 200); c.moveTo(-108, -200); c.lineTo(-108, 200); c.moveTo(108, -200); c.lineTo(108, 200); });
      c.fillStyle = hex(o.hi, 0.9); c.beginPath(); c.moveTo(-62, -96); c.quadraticCurveTo(0, -78, 62, -96); c.bezierCurveTo(40, -50, 8, -30, 0, -8); c.bezierCurveTo(-8, -30, -40, -50, -62, -96); c.fill();
      c.beginPath(); c.moveTo(-76, 196); c.quadraticCurveTo(0, 86, 76, 196); c.closePath(); c.fill();
      sk(function () { c.moveTo(-80, -200); c.bezierCurveTo(-80, -70, -14, -40, -12, 0); c.bezierCurveTo(-14, 40, -80, 70, -80, 200);
        c.moveTo(80, -200); c.bezierCurveTo(80, -70, 14, -40, 12, 0); c.bezierCurveTo(14, 40, 80, 70, 80, 200); });
      c.save(); c.setLineDash([4, 12]); sk(function () { c.moveTo(0, 4); c.lineTo(0, 150); }); c.restore();
    },
    curve: function (c, R, o, sk) {   // research and statistics
      var f = function (x) { return 150 - 300 * Math.exp(-x * x / (2 * 75 * 75)); };
      c.fillStyle = hex(o.hi, 0.85); c.beginPath(); c.moveTo(-75, 150); for (var x = -75; x <= 75; x += 3) c.lineTo(x, f(x)); c.lineTo(75, 150); c.fill();
      sk(function () { c.moveTo(-215, 150); c.lineTo(215, 150); c.moveTo(-195, 170); c.lineTo(-195, -190); });
      sk(function () { for (var x = -200; x <= 200; x += 5) c[x === -200 ? "moveTo" : "lineTo"](x, f(x)); });
      c.save(); c.setLineDash([6, 10]); sk(function () { [-75, 0, 75].forEach(function (x) { c.moveTo(x, 150); c.lineTo(x, f(x) - (x ? 0 : 0)); }); }); c.restore();
      label(c, "68%", 0, 96, 40, o.pen, 400, "Noteworthy"); label(c, "μ", 0, 192, 40, o.pen, 400, "Noteworthy");
    },
    neuron: function (c, R, o, sk) {   // biology
      var sx = -110, sy = -80, P0 = [-80, -50], P1 = [90, -20], P2 = [150, 160];
      [-2.6, -1.9, -1.2, 2.2, 2.9, -0.5].forEach(function (a) {
        var len = 85 + R() * 25, ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len;
        sk(function () { c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.cos(a + 0.25) * len * 0.5, sy + Math.sin(a + 0.25) * len * 0.5, ex, ey);
          c.moveTo(ex, ey); c.lineTo(ex + Math.cos(a - 0.6) * 40, ey + Math.sin(a - 0.6) * 40); c.moveTo(ex, ey); c.lineTo(ex + Math.cos(a + 0.6) * 38, ey + Math.sin(a + 0.6) * 38); });
      });
      c.fillStyle = hex(o.hi, 0.9); circle(c, sx, sy, 46); c.fill(); sk(function () { c.arc(sx, sy, 46, 0, TAU); });
      c.fillStyle = o.pen; circle(c, sx, sy, 13); c.fill();
      sk(function () { c.moveTo(P0[0], P0[1]); c.quadraticCurveTo(P1[0], P1[1], P2[0], P2[1]); });
      for (var i = 0; i < 4; i++) {
        var t = 0.2 + i * 0.2, u = 1 - t, x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1];
        var dx = 2 * u * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), dy = 2 * u * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]), a = Math.atan2(dy, dx);
        c.fillStyle = hex(o.hi, 0.9); c.beginPath(); c.ellipse(x, y, 26, 14, a, 0, TAU); c.fill(); sk(function () { c.ellipse(x, y, 26, 14, a, 0, TAU); });
      }
      [0.3, 1.0, 1.7].forEach(function (a) { var ex = P2[0] + Math.cos(a) * 46, ey = P2[1] + Math.sin(a) * 46; sk(function () { c.moveTo(P2[0], P2[1]); c.lineTo(ex, ey); }); c.fillStyle = o.pen; circle(c, ex, ey, 8); c.fill(); });
    },
    head: function (c, R, o, sk) {   // psychopathology: a tangle inside
      var pts = L.head(-165, -225, 330, false), q = [];
      for (var i = 0; i < 16; i++) q.push([-20 + (R() - 0.5) * 170, -95 + (R() - 0.5) * 130]);
      c.save(); c.strokeStyle = hex(o.hi, 1); c.lineWidth = 9; poly(c, L.catmull(q, 8, false), false); c.stroke(); c.restore();
      sk(function () { pts.forEach(function (p, i) { c[i ? "lineTo" : "moveTo"](p[0], p[1]); }); });
      c.save(); c.lineWidth = 3; poly(c, L.catmull(q, 8, false), false); c.stroke(); c.restore();
    },
    inkblot: function (c, R, o, sk) {   // testing: a Rorschach-style blot
      c.save(); c.globalAlpha = 0.9; h.inkblot(c, R, 0, 0, 170, o.pen); c.restore();
      c.save(); c.setLineDash([6, 12]); c.strokeStyle = hex(o.pen, 0.5); sk(function () { c.moveTo(0, -215); c.lineTo(0, 215); }); c.restore();
    },
    couch: function (c, R, o, sk) {   // interventions: the couch, the chair and the talking
      c.fillStyle = hex(o.hi, 0.85); rr(c, -215, 40, 290, 56, 22); c.fill();
      sk(function () { c.roundRect(-215, 40, 290, 56, 22); c.moveTo(-205, 70); c.quadraticCurveTo(-240, -50, -160, -62); c.quadraticCurveTo(-142, -10, -130, 40);
        c.moveTo(-190, 96); c.lineTo(-196, 140); c.moveTo(50, 96); c.lineTo(56, 140); });
      sk(function () { c.ellipse(-168, 22, 38, 18, -0.35, 0, TAU); });
      sk(function () { c.moveTo(212, -70); c.lineTo(216, 140); c.moveTo(126, 40); c.lineTo(214, 40); c.moveTo(132, 40); c.lineTo(126, 140); c.moveTo(140, 0); c.lineTo(212, 0); });
      sk(function () { c.ellipse(30, -150, 90, 56, 0, 0, TAU); c.moveTo(-20, -104); c.lineTo(-70, -60); c.lineTo(5, -96); });
      c.fillStyle = o.pen; [-10, 30, 70].forEach(function (x) { circle(c, x, -150, 8); c.fill(); });
    },
    heart: function (c, R, o, sk) {   // health, ethics and law
      function hp() { c.moveTo(-30, 170); c.bezierCurveTo(-280, 10, -170, -200, -30, -80); c.bezierCurveTo(110, -200, 220, 10, -30, 170); }
      c.fillStyle = hex(o.hi, 0.85); c.beginPath(); hp(); c.fill(); sk(hp);
      sk(function () { poly(c, [[-240, 30], [-110, 30], [-84, -30], [-58, 90], [-30, -110], [-6, 60], [14, 30], [130, 30]], false); });
      sk(function () { c.moveTo(170, -210); c.lineTo(170, -60); c.moveTo(130, -60); c.lineTo(210, -60); c.moveTo(110, -190); c.lineTo(230, -190);
        c.moveTo(110, -190); c.lineTo(92, -130); c.moveTo(110, -190); c.lineTo(128, -130); c.moveTo(230, -190); c.lineTo(212, -130); c.moveTo(230, -190); c.lineTo(248, -130);
        c.moveTo(88, -130); c.quadraticCurveTo(110, -108, 132, -130); c.moveTo(208, -130); c.quadraticCurveTo(230, -108, 252, -130); });
    },
    gears: function (c, R, o, sk) {   // cognitive
      function gear(cx, cy, r, n, rot) {
        var st = TAU / n;
        for (var i = 0; i < n; i++) {
          var a = rot + i * st;
          [[r, a], [r + 30, a + 0.14 * st], [r + 30, a + 0.44 * st], [r, a + 0.58 * st], [r, a + st]].forEach(function (p, j) {
            c[i + j === 0 ? "moveTo" : "lineTo"](cx + Math.cos(p[1]) * p[0], cy + Math.sin(p[1]) * p[0]); });
        }
        c.closePath(); c.moveTo(cx + r * 0.36, cy); c.arc(cx, cy, r * 0.36, 0, TAU);
      }
      c.fillStyle = hex(o.hi, 0.85); c.beginPath(); gear(-50, 50, 118, 11, 0); c.fill("evenodd"); sk(function () { gear(-50, 50, 118, 11, 0); });
      sk(function () { gear(96, -120, 70, 7, 0.25); });
    },
    masks: function (c, R, o, sk) {   // personality: the persona
      function mask(x, y, rot, happy, fill) {
        c.save(); c.translate(x, y); c.rotate(rot);
        function shape() { c.moveTo(-92, -88); c.quadraticCurveTo(0, -128, 92, -88); c.quadraticCurveTo(108, 60, 0, 130); c.quadraticCurveTo(-108, 60, -92, -88); }
        c.fillStyle = o.paper; c.beginPath(); shape(); c.fill(); if (fill) { c.fillStyle = hex(o.hi, 0.9); c.fill(); }
        sk(shape);
        sk(function () { [-1, 1].forEach(function (s) { var ex = s * 40; c.moveTo(ex - 24, -24); c.quadraticCurveTo(ex, happy ? -48 : -6 + s * 0, ex + 24, -24); c.quadraticCurveTo(ex, happy ? -14 : 4, ex - 24, -24); }); });
        sk(function () { if (happy) { c.moveTo(-50, 40); c.quadraticCurveTo(0, 100, 50, 40); c.quadraticCurveTo(0, 70, -50, 40); } else { c.moveTo(-46, 84); c.quadraticCurveTo(0, 30, 46, 84); } });
        c.restore();
      }
      mask(95, -40, 0.28, false, false); mask(-85, 30, -0.22, true, true);
      sk(function () { c.moveTo(-180, 20); c.bezierCurveTo(-230, 60, -180, 120, -220, 170); c.moveTo(185, -60); c.bezierCurveTo(230, -20, 190, 50, 225, 100); });
    },
    growth: function (c, R, o, sk) {   // development across the lifespan
      sk(function () { c.moveTo(-225, 190); c.lineTo(225, 190); });
      [[-150, 130], [-10, 215], [140, 310]].forEach(function (f, i) {
        var x = f[0], t = f[1], hr = t * 0.12, top = 190 - t, neck = top + hr * 2, hip = neck + t * 0.4;
        if (i === 1) { c.fillStyle = hex(o.hi, 0.9); circle(c, x, top + hr, hr); c.fill(); }
        sk(function () { c.moveTo(x + hr, top + hr); c.arc(x, top + hr, hr, 0, TAU); c.moveTo(x, neck); c.lineTo(x, hip); c.lineTo(x - t * 0.14, 190); c.moveTo(x, hip); c.lineTo(x + t * 0.14, 190);
          c.moveTo(x - t * 0.2, neck + t * 0.2); c.lineTo(x, neck + t * 0.08); c.lineTo(x + t * 0.2, neck + t * 0.2); });
      });
      c.save(); c.setLineDash([10, 12]); sk(function () { c.moveTo(-170, 20); c.quadraticCurveTo(-40, -180, 100, -175); }); c.restore();
      sk(function () { head(c, 100, -175, -0.05, 24); });
    },
    bubbles: function (c, R, o, sk) {   // social: people talking
      c.fillStyle = hex(o.hi, 0.85); c.beginPath(); c.ellipse(-70, -90, 145, 92, 0, 0, TAU); c.fill();
      sk(function () { c.ellipse(-70, -90, 145, 92, 0, 0, TAU); c.moveTo(-120, -4); c.lineTo(-150, 70); c.lineTo(-70, 0); });
      sk(function () { c.ellipse(115, 40, 105, 70, 0, 0, TAU); c.moveTo(150, 104); c.lineTo(185, 160); c.lineTo(110, 110); });
      c.fillStyle = o.pen; [-130, -70, -10].forEach(function (x) { circle(c, x, -90, 11); c.fill(); });
      label(c, "?", 115, 44, 90, o.pen, 700, "'Marker Felt'");
      [[-170, 150], [215, 205]].forEach(function (p) { sk(function () { c.moveTo(p[0] + 26, p[1]); c.arc(p[0], p[1], 26, 0, TAU); c.moveTo(p[0] - 44, p[1] + 74); c.quadraticCurveTo(p[0], p[1] + 10, p[0] + 44, p[1] + 74); }); });
    },
    checklist: function (c, R, o, sk) {   // cheat sheets
      c.save(); c.rotate(-0.05);
      c.fillStyle = "#ffffff"; c.fillRect(-175, -205, 310, 400); sk(function () { c.rect(-175, -205, 310, 400); });
      for (var i = 0; i < 5; i++) {
        var y = -140 + i * 72;
        sk(function () { c.rect(-145, y - 22, 40, 40); c.moveTo(-80, y); for (var x = -80; x <= 100; x += 10) c.lineTo(x, y + Math.sin(x * 0.12 + i) * 5); });
        if (i < 4) { c.save(); c.strokeStyle = "#d9433d"; sk(function () { c.moveTo(-142, y - 4); c.lineTo(-126, y + 14); c.lineTo(-96, y - 34); }); c.restore(); }
      }
      c.restore();
      var st = []; for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 26 : 62; st.push([175 + Math.cos(a) * r, -165 + Math.sin(a) * r]); }
      c.fillStyle = hex(o.hi, 0.95); poly(c, st, true); c.fill(); sk(function () { st.forEach(function (p, j) { c[j ? "lineTo" : "moveTo"](p[0], p[1]); }); c.closePath(); });
      sk(function () { poly(c, [[190, 60], [150, 140], [185, 140], [160, 215], [225, 115], [190, 115], [215, 60]], true); });
    }
  };
  function didi(ctx, R, o) {
    var red = "#e06666";
    ctx.fillStyle = o.paper; ctx.fillRect(0, 0, W, H);
    for (var y = 120; y < H; y += 44) { ctx.fillStyle = hex("#9cc0e6", 0.55); ctx.fillRect(0, y, W, 2); }
    ctx.fillStyle = hex(red, 0.7); ctx.fillRect(150, 0, 3, H);
    L.text(ctx, "Psycho Didi  ·  Notes", { x: 180, y: 150, w: 560, weight: 400, max: 36, family: "'Marker Felt'", color: red, lines: 1 });
    var tt = { x: 180, y: 252, w: 560, weight: 700, max: 92, min: 50, family: "'Marker Felt'", color: o.pen, lines: 2, lh: 1.04 };
    var f = L.fit(ctx, o.title, tt);
    L.setFont(ctx, 700, f.size, "'Marker Felt'");
    ctx.save(); ctx.translate(176, 252 - f.size * 0.2); ctx.rotate(-0.012); ctx.fillStyle = hex(o.hi, 0.6);
    rr(ctx, 0, -f.size * 0.2, ctx.measureText(f.lines[0]).width + 14, f.size * 0.42, f.size * 0.2); ctx.fill(); ctx.restore();
    y = L.text(ctx, o.title, tt);
    L.text(ctx, o.sub, { x: 180, y: y + 50, w: 560, weight: 400, max: 34, min: 24, family: "Noteworthy", color: hex(o.pen, 0.85), lines: 1 });
    ctx.save(); ctx.translate(455, 690); ctx.scale(1.12, 1.12); ctx.strokeStyle = o.pen; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    DOODLE[o.doodle](ctx, R, o, function (fn) { for (var p = 0; p < 2; p++) { ctx.save(); ctx.translate((R() - 0.5) * 3.5, (R() - 0.5) * 3.5); ctx.beginPath(); fn(); ctx.stroke(); ctx.restore(); } });
    ctx.restore();
    var sx = 590 + (R() - 0.5) * 30, rot = (R() - 0.5) * 0.18;
    ctx.save(); ctx.translate(sx, 1012); ctx.rotate(rot); ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    ctx.fillStyle = o.note[2]; ctx.fillRect(-112, -72, 224, 144); ctx.restore();
    ctx.save(); ctx.translate(sx, 1012); ctx.rotate(rot);
    L.text(ctx, o.note[0], { x: -100, y: -2, w: 200, weight: 700, max: 46, min: 24, family: "'Marker Felt'", color: o.pen, lines: 1, align: "center" });
    L.text(ctx, o.note[1], { x: -100, y: 40, w: 200, weight: 400, max: 26, min: 16, family: "'Marker Felt'", color: o.pen, lines: 1, align: "center" });
    ctx.restore();
    L.imprint(ctx, 180, 1160, hex(o.pen, 0.6));
  }
  [["history", "History of Psychology", "Wundt's lab to positive psychology", "hourglass", "#fbf4e2", "#6b3f1d", "#ffd166", ["1879", "Wundt's lab", "#ffe066"]],
   ["research", "Research & Statistics", "Designs, sampling and the tests", "curve", "#eef5fb", "#1f3a8a", "#8fd3ff", ["p < .05", "reject the null", "#ffe066"]],
   ["biology", "Biology of Behaviour", "Neurons, the brain and hormones", "neuron", "#eef7ee", "#1d6b45", "#b5e48c", ["-70 mV", "at rest", "#ff9ec4"]],
   ["psychopathology", "Psycho- pathology", "MSE, classification, every disorder", "head", "#fcefee", "#7a1f3d", "#ffb3c1", ["MSE", "first, always", "#a8d8ff"]],
   ["testing", "Psychological Testing", "Every test paired to its author", "inkblot", "#f4f1fa", "#2b2160", "#cdb4ff", ["10 cards", "Rorschach", "#ffe066"]],
   ["interventions", "Interventions", "Every therapy family, Freud to CBT", "couch", "#fdf5e6", "#0f5f6b", "#99e2d0", ["CBT", "three waves", "#ffc078"]],
   ["health", "Health, Ethics & Laws", "Stress, coping, consent and the Acts", "heart", "#fff1ee", "#a32626", "#ffb4a2", ["MHCA", "2017", "#b8f0a0"]],
   ["cognitive", "Cognitive Psychology", "Perception, memory, thinking, language", "gears", "#eef3fb", "#243b8f", "#ffd166", ["7 ± 2", "Miller", "#ff9ec4"]],
   ["personality", "Personality & Motivation", "Every theory with its theorist", "masks", "#f7f0fb", "#5b2a86", "#f7aef8", ["OCEAN", "Big Five", "#ffe066"]],
   ["developmental", "Developmental Psychology", "The stage theories as tables", "growth", "#f1f8ec", "#2f6b1d", "#ffd6a5", ["Piaget", "four stages", "#a8d8ff"]],
   ["social", "Social Psychology", "Attitudes, conformity and groups", "bubbles", "#fff6e5", "#9a3b12", "#ffcf56", ["Asch", "the lines", "#b8f0a0"]],
   ["cheatsheets", "Cheat Sheets", "The rapid-revision recall bank", "checklist", "#fbf6e8", "#1f3a8a", "#ff9ec4", ["Recall", "who did what", "#ffe066"]]
  ].forEach(function (b) {
    N.add("psycho-didi-" + b[0], { draw: didi, title: b[1], sub: b[2], doodle: b[3], paper: b[4], pen: b[5], hi: b[6], note: b[7] });
  });

  // ======================= 3. Exam plans: an atlas series (a map board, the plan drawn on it) =======================
  var PC = "#f3ecdd", PA = "#ffb547", PI = "#10303b";
  function topo(ctx, R) {
    ctx.lineWidth = 1.6;
    for (var k = 0; k < 3; k++) {
      var cx = 60 + R() * 680, cy = 40 + R() * 700, ph = R() * 6;
      for (var j = 1; j < 11; j++) {
        ctx.strokeStyle = hex(PC, j % 4 === 0 ? 0.12 : 0.055); ctx.beginPath();
        for (var t = 0; t <= 90; t++) {
          var a = t / 90 * TAU, r = j * 32 * (1 + 0.16 * Math.sin(a * 3 + ph + j * 0.2) + 0.07 * Math.sin(a * 5 - ph));
          ctx[t ? "lineTo" : "moveTo"](cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r * 0.85);
        }
        ctx.stroke();
      }
    }
    ctx.strokeStyle = hex(PC, 0.05); ctx.lineWidth = 1;
    for (var x = 100; x < W; x += 100) line(ctx, x, 0, x, 780);
    for (var y = 80; y < 780; y += 100) line(ctx, 0, y, W, y);
  }
  function pin(ctx, x, y, s, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - s * 0.5, y - s * 0.9, x - s, y - s * 1.2, x - s, y - s * 1.75);
    ctx.arc(x, y - s * 1.75, s, Math.PI, TAU); ctx.bezierCurveTo(x + s, y - s * 1.2, x + s * 0.5, y - s * 0.9, x, y); ctx.fill();
    ctx.fillStyle = "#0b2430"; circle(ctx, x, y - s * 1.75, s * 0.38); ctx.fill();
  }
  function doc(ctx, x, y, w, hh, fill, ink) {   // a page with a folded corner
    var f = w * 0.24; ctx.fillStyle = fill; poly(ctx, [[x, y], [x + w - f, y], [x + w, y + f], [x + w, y + hh], [x, y + hh]], true); ctx.fill();
    ctx.fillStyle = hex(ink, 0.25); poly(ctx, [[x + w - f, y], [x + w - f, y + f], [x + w, y + f]], true); ctx.fill();
    for (var i = 0; i < 4; i++) { ctx.fillStyle = hex(ink, 0.28); rr(ctx, x + w * 0.16, y + hh * 0.38 + i * hh * 0.13, w * (i === 3 ? 0.4 : 0.68), Math.max(4, hh * 0.04), 3); ctx.fill(); }
  }
  function tick(ctx, x, y, s, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw || s * 0.22; poly(ctx, [[x - s * 0.5, y], [x - s * 0.15, y + s * 0.35], [x + s * 0.55, y - s * 0.45]], false); ctx.stroke(); }
  var PLAN = {
    calendar: function (ctx, R) {   // December, the 7th ringed, the 10th marked
      var x0 = 150, y0 = 120, w = 530, cw = w / 7;
      card(ctx, x0, y0, w, 560, 26, PC); ctx.fillStyle = PA; rr(ctx, x0, y0, w, 104, [26, 26, 0, 0]); ctx.fill();
      label(ctx, "DECEMBER", x0 + w / 2, y0 + 56, 42, PI, 800, SANS, "center", 8);
      [x0 + 120, x0 + w - 120].forEach(function (x) { ctx.strokeStyle = "#0b2430"; ctx.lineWidth = 10; line(ctx, x, y0 - 24, x, y0 + 16); });
      "MTWTFSS".split("").forEach(function (d, i) { label(ctx, d, x0 + cw * (i + 0.5), y0 + 144, 22, hex(PI, 0.5), 700); });
      for (var d = 1; d <= 31; d++) {
        var cx = x0 + cw * (d % 7 + 0.5), cy = y0 + 210 + Math.floor(d / 7) * 72;
        if (d === 10) { ctx.fillStyle = PI; circle(ctx, cx, cy, 30); ctx.fill(); }
        label(ctx, String(d), cx, cy + 1, 30, d === 10 ? PC : hex(PI, d < 7 ? 0.35 : 0.85), d === 7 || d === 10 ? 800 : 600);
        if (d < 7) { ctx.strokeStyle = hex("#c9772a", 0.85); ctx.lineWidth = 4; line(ctx, cx - 16, cy + 14, cx + 16, cy - 14); }
        if (d === 7) { ctx.strokeStyle = "#e07b16"; ctx.lineWidth = 5; for (var k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 2, cy, 38 - k * 3, 31, -0.2 + k * 0.3, 0, TAU); ctx.stroke(); } }
      }
      ctx.save(); ctx.strokeStyle = "#e07b16"; ctx.lineWidth = 4; ctx.setLineDash([2, 10]); ctx.beginPath();
      ctx.moveTo(x0 + cw * 0.5 + 20, y0 + 210 + 72 - 40); ctx.quadraticCurveTo(x0 + cw * 2, y0 + 210 + 72 - 100, x0 + cw * 3.5 - 6, y0 + 210 + 72 - 36); ctx.stroke(); ctx.restore();
    },
    hub: function (ctx, R) {   // one syllabus, four entrances
      var c = [415, 390], P = [[175, 230, "IHBAS"], [650, 215, "CIP"], [190, 660, "JSS"], [640, 650, "DIMHANS"]];
      ctx.strokeStyle = hex(PC, 0.7); ctx.lineWidth = 6; ctx.setLineDash([2, 14]);
      P.forEach(function (p) { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo((c[0] + p[0]) / 2 + (R() - 0.5) * 140, (c[1] + p[1]) / 2 + (R() - 0.5) * 100, p[0], p[1] - 8); ctx.stroke(); });
      ctx.setLineDash([]);
      ctx.fillStyle = hex(PA, 0.18); circle(ctx, c[0], c[1], 130); ctx.fill(); ctx.fillStyle = PC; circle(ctx, c[0], c[1], 96); ctx.fill();
      doc(ctx, c[0] - 38, c[1] - 52, 76, 104, PI, PC);
      P.forEach(function (p) { pin(ctx, p[0], p[1], 32, PA); label(ctx, p[2], p[0], p[1] + 36, 28, PC, 800, SANS, "center", 3); });
    },
    hexes: function (ctx, R) {   // six areas around one syllabus
      var cx = 415, cy = 400, r = 100, d = r * Math.sqrt(3) + 16;
      function hx(x, y, rad) { ctx.beginPath(); for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rad, y + Math.sin(a) * rad); } ctx.closePath(); }
      for (var i = 0; i < 6; i++) {
        var a = -Math.PI * 2 / 3 + i * Math.PI / 3, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, done = i < 3;
        hx(x, y, r); ctx.fillStyle = done ? PC : hex(PC, 0.08); ctx.fill(); ctx.strokeStyle = PC; ctx.lineWidth = 6; ctx.stroke();
        label(ctx, String(i + 1), x, y + 3, 64, done ? PI : PC, 800);
      }
      hx(cx, cy, r); ctx.fillStyle = PA; ctx.fill(); tick(ctx, cx, cy + 6, 70, PI, 14);
    },
    tree: function (ctx, R) {   // the RCI syllabus, branching to six entrances
      var top = [415, 330], N6 = ["IHBAS", "NIMHANS", "CIP", "RML", "DIMHANS", "JSS"];
      card(ctx, 340, 70, 150, 200, 10, PC); for (var i = 0; i < 6; i++) { ctx.fillStyle = hex(PI, 0.3); rr(ctx, 362, 104 + i * 22, i % 3 === 2 ? 60 : 106, 7, 3); ctx.fill(); }
      ctx.fillStyle = PA; circle(ctx, 466, 246, 26); ctx.fill(); ctx.strokeStyle = PI; ctx.lineWidth = 3; circle(ctx, 466, 246, 18); ctx.stroke();
      ctx.strokeStyle = hex(PC, 0.8); ctx.lineWidth = 7; line(ctx, 415, 270, 415, 330);
      N6.forEach(function (n, i) {
        var x = 130 + i * 114, y = 590, hot = i === 0 || i === 3;
        ctx.strokeStyle = hex(PC, 0.8); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.bezierCurveTo(top[0], 470, x, 440, x, y - 34); ctx.stroke();
        ctx.fillStyle = hot ? PA : "#0e2a36"; circle(ctx, x, y, 34); ctx.fill(); ctx.strokeStyle = hot ? PA : PC; ctx.stroke();
        label(ctx, n, x, y + 70, 21, PC, 800, SANS, "center", 1.5);
      });
      ctx.fillStyle = PC; circle(ctx, top[0], top[1], 12); ctx.fill();
    },
    venn: function (ctx, R) {   // what carries across
      var a = [305, 390], b = [525, 390], r = 205;
      ctx.fillStyle = hex(PC, 0.08); circle(ctx, a[0], a[1], r); ctx.fill(); circle(ctx, b[0], b[1], r); ctx.fill();
      ctx.save(); circle(ctx, a[0], a[1], r); ctx.clip(); ctx.fillStyle = PA; circle(ctx, b[0], b[1], r); ctx.fill(); ctx.restore();
      ctx.strokeStyle = PC; ctx.lineWidth = 7; circle(ctx, a[0], a[1], r); ctx.stroke(); circle(ctx, b[0], b[1], r); ctx.stroke();
      label(ctx, "IHBAS", 215, 392, 46, PC, 800, SANS, "center", 2); label(ctx, "RML", 618, 392, 46, PC, 800, SANS, "center", 2);
      for (var i = 0; i < 5; i++) { ctx.fillStyle = hex(PI, 0.5); rr(ctx, 380, 320 + i * 30, i % 2 ? 50 : 70, 8, 4); ctx.fill(); }
    },
    stopwatch: function (ctx, R) {   // the 15-minute read
      var cx = 415, cy = 430, r = 230;
      ctx.fillStyle = PC; rr(ctx, cx - 40, cy - r - 70, 80, 34, 10); ctx.fill(); rr(ctx, cx - 15, cy - r - 40, 30, 40, 4); ctx.fill();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); rr(ctx, -16, -r - 34, 32, 30, 6); ctx.fill(); ctx.restore();
      ctx.fillStyle = hex(PC, 0.1); circle(ctx, cx, cy, r); ctx.fill();
      ctx.fillStyle = PA; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r - 34, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PC; ctx.lineWidth = 16; circle(ctx, cx, cy, r); ctx.stroke();
      for (var t = 0; t < 60; t++) { var a = t / 60 * TAU; ctx.lineWidth = t % 5 ? 3 : 6; line(ctx, cx + Math.cos(a) * (r - (t % 5 ? 22 : 34)), cy + Math.sin(a) * (r - (t % 5 ? 22 : 34)), cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12)); }
      ctx.lineWidth = 12; line(ctx, cx, cy, cx + r - 50, cy); ctx.fillStyle = PC; circle(ctx, cx, cy, 18); ctx.fill();
      label(ctx, "15 MIN", cx, cy + 105, 40, PC, 800, SANS, "center", 4);
    },
    gantt: function (ctx, R) {   // six weeks, block by block
      var x0 = 170, x1 = 710, y0 = 160, cw = (x1 - x0) / 6;
      for (var k = 0; k <= 6; k++) { ctx.strokeStyle = hex(PC, k % 6 ? 0.22 : 0.5); ctx.lineWidth = 2; ctx.setLineDash(k % 6 ? [4, 8] : []); line(ctx, x0 + k * cw, y0 - 10, x0 + k * cw, 690); }
      ctx.setLineDash([]);
      for (k = 0; k < 6; k++) label(ctx, "W" + (k + 1), x0 + (k + 0.5) * cw, y0 - 44, 32, PC, 800);
      [[0, 1.4], [0.7, 1.5], [1.5, 1.3], [2.2, 1.6], [3.1, 1.2], [3.8, 1.4], [4.6, 1.4]].forEach(function (b, i) {
        var y = y0 + 14 + i * 74, x = x0 + b[0] * cw, w = b[1] * cw;
        ctx.fillStyle = hex(PC, 0.35); circle(ctx, 120, y + 27, 10); ctx.fill();
        rr(ctx, x, y, w, 54, 14); if (i < 2) { ctx.fillStyle = PA; ctx.fill(); } else if (i === 2) { ctx.fillStyle = PC; ctx.fill(); } else { ctx.strokeStyle = PC; ctx.lineWidth = 5; ctx.stroke(); }
      });
    },
    cards: function (ctx, R) {   // small cards for bad days, one at a time
      for (var i = 0; i < 7; i++) {
        ctx.save(); ctx.translate(440, 820); ctx.rotate(-0.6 + i * 0.2);
        card(ctx, -78, -560, 156, 220, 16, mix(PC, "#163a4a", 0.42 - i * 0.03)); ctx.restore();
      }
      ctx.save(); ctx.translate(440, 250); ctx.rotate(0.04);
      card(ctx, -120, -170, 240, 330, 22, PA); label(ctx, "1", 0, -40, 150, PI, 800);
      for (var j = 0; j < 3; j++) { ctx.fillStyle = hex(PI, 0.35); rr(ctx, -70, 70 + j * 26, j === 2 ? 80 : 140, 9, 4); ctx.fill(); }
      ctx.restore();
      // a mug, still warm
      var mx = 150, my = 640; ctx.fillStyle = PC; rr(ctx, mx - 50, my - 70, 100, 110, [8, 8, 26, 26]); ctx.fill();
      ctx.strokeStyle = PC; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(mx + 54, my - 18, 24, -1.3, 1.3); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = hex(PC, 0.7); [-18, 12].forEach(function (dx) { ctx.beginPath(); ctx.moveTo(mx + dx, my - 90); ctx.bezierCurveTo(mx + dx - 16, my - 120, mx + dx + 16, my - 140, mx + dx, my - 170); ctx.stroke(); });
    },
    screen: function (ctx, R) {   // what to watch, ranked
      ctx.fillStyle = hex("#04121a", 0.55); rr(ctx, 150, 100, 530, 320, 26); ctx.fill(); ctx.strokeStyle = PC; ctx.lineWidth = 12; ctx.stroke();
      ctx.fillStyle = PC; poly(ctx, [[372, 420], [458, 420], [480, 470], [350, 470]], true); ctx.fill();
      ctx.fillStyle = PA; circle(ctx, 415, 250, 74); ctx.fill(); ctx.fillStyle = PI; poly(ctx, [[392, 210], [452, 250], [392, 290]], true); ctx.fill();
      ctx.fillStyle = hex(PC, 0.3); rr(ctx, 190, 380, 450, 8, 4); ctx.fill(); ctx.fillStyle = PA; rr(ctx, 190, 380, 190, 8, 4); ctx.fill();
      [["tick", 360], ["?", 280], ["x", 200]].forEach(function (r, i) {
        var y = 548 + i * 66;
        if (r[0] === "tick") tick(ctx, 200, y, 44, PA, 9);
        else if (r[0] === "?") label(ctx, "?", 200, y + 2, 50, PC, 800);
        else { ctx.strokeStyle = hex(PC, 0.5); ctx.lineWidth = 8; line(ctx, 184, y - 16, 216, y + 16); line(ctx, 216, y - 16, 184, y + 16); }
        ctx.fillStyle = hex(PC, i === 2 ? 0.3 : 0.7); rr(ctx, 260, y - 9, r[1], 18, 9); ctx.fill();
      });
    },
    books: function (ctx, R) {   // the four references
      var base = 660, B = [[170, 98, 430, PC], [278, 108, 480, PA], [396, 92, 400, "#7fb7c9"], [500, 112, 452, "#e98a6b"]];
      B.forEach(function (b, i) {
        ctx.save(); ctx.translate(b[0] + b[1], base); if (i === 3) ctx.rotate(0.14); ctx.translate(-b[1], 0);
        card(ctx, 0, -b[2], b[1], b[2], 8, b[3]);
        ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(0, -b[2] + 34, b[1], 12); ctx.fillRect(0, -64, b[1], 12);
        ctx.fillStyle = "rgba(0,0,0,.28)"; rr(ctx, b[1] * 0.3, -b[2] + 90, b[1] * 0.4, b[2] * 0.42, 6); ctx.fill();
        label(ctx, String(i + 1), b[1] / 2, -40 + 1, 26, "rgba(0,0,0,.5)", 800);
        ctx.restore();
      });
      ctx.fillStyle = PC; rr(ctx, 120, base, 600, 14, 4); ctx.fill();
    },
    route: function (ctx, R) {   // which paper first, second, third
      var pts = L.catmull([[130, 690], [250, 590], [190, 450], [350, 380], [520, 450], [620, 300], [500, 190], [640, 110]], 14, false);
      ctx.strokeStyle = PC; ctx.lineWidth = 8; ctx.setLineDash([2, 18]); poly(ctx, pts, false); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = PC; circle(ctx, 130, 690, 14); ctx.fill();
      [[250, 590], [520, 450], [500, 190]].forEach(function (p, i) {
        ctx.fillStyle = i === 0 ? PA : PC; circle(ctx, p[0], p[1], 44); ctx.fill(); ctx.strokeStyle = "#0b2430"; ctx.lineWidth = 5; circle(ctx, p[0], p[1], 34); ctx.stroke();
        label(ctx, String(i + 1), p[0], p[1] + 3, 46, PI, 800);
      });
      ctx.strokeStyle = PC; ctx.lineWidth = 7; line(ctx, 640, 110, 640, 20); ctx.fillStyle = PA; poly(ctx, [[640, 20], [712, 42], [640, 66]], true); ctx.fill();
    },
    papers: function (ctx, R) {   // the library of past papers
      var w = 112, hh = 146, gx = 34, gy = 44, x0 = 415 - (4 * w + 3 * gx) / 2, y0 = 120;
      for (var i = 0; i < 12; i++) {
        var x = x0 + (i % 4) * (w + gx), y = y0 + Math.floor(i / 4) * (hh + gy), key = R() < 0.55;
        doc(ctx, x, y, w, hh, hex(PC, key ? 0.95 : 0.55), PI);
        if (key) { ctx.fillStyle = PA; circle(ctx, x + w - 4, y + hh - 6, 22); ctx.fill(); tick(ctx, x + w - 4, y + hh - 4, 22, PI, 5); }
      }
    },
    histogram: function (ctx, R) {   // 2,662 scores, and where yours sits
      var base = 650, x0 = 120, n = 34, bw = 17, gp = 2.5, at = 27;
      for (var i = 0; i < n; i++) {
        var t = i / n, v = Math.pow(t * 3.2, 2.2) * Math.exp(-t * 6.2) * (0.9 + R() * 0.2), hgt = Math.max(6, v * 1700);
        ctx.fillStyle = i === at ? PA : hex(PC, i > at ? 0.35 : 0.7); ctx.fillRect(x0 + i * (bw + gp), base - hgt, bw, hgt);
      }
      ctx.fillStyle = PC; ctx.fillRect(100, base, 620, 5);
      var px = x0 + at * (bw + gp) + bw / 2; pin(ctx, px, base - 120, 26, PA);
      ctx.fillStyle = PA; rr(ctx, px - 105, 120, 210, 74, 14); ctx.fill(); label(ctx, "RANK 163", px, 158, 34, PI, 800, SANS, "center", 2);
      ctx.strokeStyle = PA; ctx.lineWidth = 4; line(ctx, px, 194, px, base - 190);
    },
    cutbars: function (ctx, R) {   // every selected candidate, the cut-off and your row
      var base = 660, x0 = 120, n = 30, bw = 16, gp = 4, cut = 18, ch = 0;
      for (var i = 0; i < n; i++) {
        var hgt = 500 - i * 11 - R() * 10; if (i === cut - 1) ch = hgt;
        ctx.fillStyle = i === cut ? PA : hex(PC, i < cut ? 0.8 : 0.28); ctx.fillRect(x0 + i * (bw + gp), base - hgt, bw, hgt);
      }
      ctx.fillStyle = PC; ctx.fillRect(100, base, 620, 5);
      ctx.strokeStyle = PA; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); line(ctx, 100, base - ch - 4, 720, base - ch - 4); ctx.setLineDash([]);
      label(ctx, "CUT-OFF", 716, base - ch - 34, 24, PA, 800, SANS, "right", 3);
    },
    dotcols: function (ctx, R) {   // three sittings: top score, last seat
      [["APR 2024", 236, 0.5], ["OCT 2024", 416, 0.6], ["SEP 2025", 596, 0.45]].forEach(function (c, j) {
        if (j === 1) { ctx.fillStyle = hex(PC, 0.09); rr(ctx, c[1] - 76, 110, 152, 610, 20); ctx.fill(); }
        var cut = 170 + c[2] * 420;
        for (var i = 0; i < 16; i++) {
          var y = 214 + i * 30, x = c[1] + (i % 2 ? -1 : 1) * (14 + R() * 30);
          ctx.fillStyle = y < cut ? PC : hex(PC, 0.3); circle(ctx, x, y, 12); ctx.fill();
        }
        var st = []; for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 11 : 26; st.push([c[1] + Math.cos(a) * r, 160 + Math.sin(a) * r]); }
        ctx.fillStyle = PA; poly(ctx, st, true); ctx.fill();
        ctx.strokeStyle = PA; ctx.lineWidth = 7; line(ctx, c[1] - 74, cut, c[1] + 74, cut);
        label(ctx, c[0], c[1], 750, 22, PC, 800, SANS, "center", 2);
      });
    },
    coverage: function (ctx, R) {   // 60 documents, matched one by one
      var s = 52, g = 10, x0 = 415 - (10 * s + 9 * g) / 2, y0 = 170;
      for (var i = 0; i < 60; i++) {
        var x = x0 + (i % 10) * (s + g), y = y0 + Math.floor(i / 10) * (s + g), v = R();
        rr(ctx, x, y, s, s, 10);
        if (v < 0.6) { ctx.fillStyle = PC; ctx.fill(); } else if (v < 0.82) { ctx.fillStyle = PA; ctx.fill(); } else { ctx.strokeStyle = hex(PC, 0.6); ctx.lineWidth = 4; ctx.stroke(); }
      }
      [[PC, "LIVE", 200], [PA, "NEW", 380], [null, "OTHER", 540]].forEach(function (l) {
        rr(ctx, l[2], 600, 34, 34, 8); if (l[0]) { ctx.fillStyle = l[0]; ctx.fill(); } else { ctx.strokeStyle = hex(PC, 0.6); ctx.lineWidth = 4; ctx.stroke(); }
        label(ctx, l[1], l[2] + 48, 618, 24, PC, 800, SANS, "left", 3);
      });
    },
    countdown: function (ctx, R) {   // the last four days
      [4, 3, 2, 1].forEach(function (n, i) {
        ctx.save(); ctx.translate(190 + i * 150, 360 + (i % 2) * 24); ctx.rotate((i - 1.5) * 0.06);
        card(ctx, -66, -150, 132, 300, 16, n === 1 ? PA : PC);
        ctx.fillStyle = "#0b2430"; rr(ctx, -66, -150, 132, 62, [16, 16, 0, 0]); ctx.fill();
        label(ctx, "NOV", 0, -118, 26, PC, 800, SANS, "center", 4);
        label(ctx, String(n), 0, 30, 130, PI, 800);
        label(ctx, n === 1 ? "DAY LEFT" : "DAYS LEFT", 0, 116, 15, hex(PI, 0.7), 800, SANS, "center", 1.5);
        ctx.restore();
      });
      ctx.strokeStyle = hex(PC, 0.7); ctx.lineWidth = 5; ctx.setLineDash([2, 14]); line(ctx, 130, 640, 700, 640); ctx.setLineDash([]);
      [190, 340, 490, 640].forEach(function (x, i) { ctx.fillStyle = i === 3 ? PA : PC; circle(ctx, x, 640, i === 3 ? 16 : 10); ctx.fill(); });
    }
  };
  function plans(ctx, R, o) {
    L.fillBg(ctx, o.bg, "#04121a", 430, 340);
    topo(ctx, R);
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; PLAN[o.art](ctx, R, o); ctx.restore();
    ctx.fillStyle = PC; ctx.fillRect(0, 780, W, H - 780); L.rule(ctx, 0, 780, W, PA, 10);
    L.caps(ctx, "Exam plans  ·  " + o.k, { x: X0, y: 852, w: X1 - X0, weight: 700, max: 21, min: 14, family: SANS, color: "#b5651d", track: 0.24, lines: 1 });
    var y = L.text(ctx, o.title, { x: X0, y: 930, w: X1 - X0, weight: 800, max: 74, min: 40, family: SANS, color: PI, lines: 2, lh: 1, track: -0.03 });
    L.text(ctx, o.sub, { x: X0, y: y + 38, w: X1 - X0, weight: 500, max: 27, min: 20, family: SANS, color: hex(PI, 0.72), lines: 2, lh: 1.2 });
    L.imprint(ctx, X0, 1160, hex(PI, 0.6));
  }
  var BOARDS = ["#174052", "#1c3358", "#1a4a3e", "#2b3452"];
  [["dimhans-plan", "calendar", "DIMHANS", "The DIMHANS Plan", "Day by day to the paper on 7 Dec, then the interview"],
   ["syllabus-hub", "hub", "All four entrances", "Entrance Syllabus Hub", "IHBAS, CIP, JSS and DIMHANS side by side"],
   ["six-areas", "hexes", "The whole prep", "Six Areas, One Syllabus", "Every block in one order, ticked off as you go"],
   ["rci-syllabus", "tree", "RCI", "The RCI Syllabus", "And where the six entrances take their questions from"],
   ["ihbas-vs-rml", "venn", "IHBAS and RML", "IHBAS vs RML", "What actually carries across"],
   ["last-minute-revision", "stopwatch", "Exam day", "Last-Minute Revision", "The 15-minute read before you walk in"],
   ["study-plan", "gantt", "The long view", "How Long Will It Take?", "The scope, a 6-week first pass and the smarter route"],
   ["flare-study", "cards", "Bad days", "Studying During a Flare-Up", "Small cards, one concept at a time"],
   ["what-to-watch", "screen", "SWAYAM and NPTEL", "What to Watch", "Every free course run, ranked watch, maybe or skip"],
   ["clinical-refs", "books", "References", "The Four References", "Foundations of clinical psychology, cited right"],
   ["pyq-order", "route", "Past papers", "PYQ Order", "Which past paper to sit first, and why"],
   ["pyq-list", "papers", "Past papers", "PYQ Library", "Every past paper in your material"],
   ["nimhans-mclinpsy-2026", "histogram", "NIMHANS", "NIMHANS M.Clin.Psy 2026", "Where your 163 lands on the merit list"],
   ["nimhans-cutoff", "cutbars", "NIMHANS", "NIMHANS 2025 Cut-offs", "M.Phil Clinical Psychology, every selected candidate"],
   ["ihbas-cutoff", "dotcols", "IHBAS", "IHBAS Cut-offs", "Real top scores and the last seat, three sittings"],
   ["pyq-coverage", "coverage", "Past papers", "PYQ Coverage", "Your 25 April batch, matched one by one"],
   ["ihbas-last-days", "countdown", "IHBAS", "IHBAS: the Last 4 Days", "The plan for 29 Nov, kept for the record"]
  ].forEach(function (b, i) {
    N.add(b[0], { draw: plans, art: b[1], k: b[2], title: b[3], sub: b[4], bg: BOARDS[i % 4] });
  });

  // ======================= 4. Interview prep: the stage series (a spotlight, the room, the words) =======================
  var IVC = "#fbeee6", IVA = "#ff8a6b", IVG = "#ffcf70", IVD = "#1c0b17";
  // art drawn with the floor at y = 0, x from -300 to 300, up to 560 tall
  var STAGE = {
    mic: function (c, R) {
      c.fillStyle = IVC; c.beginPath(); c.ellipse(0, -12, 110, 22, 0, 0, TAU); c.fill(); rr(c, -9, -262, 18, 250, 9); c.fill();
      c.strokeStyle = IVC; c.lineWidth = 14; c.beginPath(); c.arc(0, -372, 96, 0.12, Math.PI - 0.12); c.stroke();
      c.save(); rr(c, -72, -545, 144, 250, 72); c.clip(); c.fillStyle = IVA; c.fillRect(-80, -550, 160, 260);
      c.strokeStyle = hex(IVD, 0.3); c.lineWidth = 5; for (var y = -530; y <= -300; y += 20) line(c, -80, y, 80, y); c.restore();
      c.fillStyle = IVC; rr(c, -82, -408, 164, 24, 12); c.fill();
      c.strokeStyle = IVG; c.lineWidth = 9;
      [120, 168, 216].forEach(function (r, i) { c.globalAlpha = 1 - i * 0.28; [0, Math.PI].forEach(function (a) { c.beginPath(); c.arc(0, -430, r, a - 0.42, a + 0.42); c.stroke(); }); });
      c.globalAlpha = 1;
    },
    panel: function (c, R) {   // three examiners, a long table, the empty chair
      [-190, 0, 190].forEach(function (x, i) {
        c.fillStyle = i === 1 ? IVC : mix(IVC, IVD, 0.3); circle(c, x, -415, 46); c.fill(); c.beginPath(); c.arc(x, -255, 96, Math.PI, TAU); c.fill();
      });
      c.fillStyle = IVC; rr(c, -300, -272, 600, 24, 6); c.fill(); c.fillStyle = IVA; rr(c, -284, -248, 568, 160, 4); c.fill();
      [-190, 0, 190].forEach(function (x) { c.fillStyle = IVG; rr(c, x - 44, -300, 88, 28, 4); c.fill(); });
      c.fillStyle = IVG; rr(c, -80, -210, 160, 150, 28); c.fill(); c.fillStyle = mix(IVG, IVD, 0.3); rr(c, -92, -70, 184, 26, 10); c.fill();
      c.strokeStyle = mix(IVG, IVD, 0.3); c.lineWidth = 12; line(c, -76, -44, -84, 0); line(c, 76, -44, 84, 0);
    },
    thesis: function (c, R) {   // a bound thesis
      c.fillStyle = hex("#000000", 0.3); c.beginPath(); c.ellipse(20, -6, 230, 22, 0, 0, TAU); c.fill();
      c.fillStyle = mix(IVA, IVD, 0.35); poly(c, [[-180, -500], [-136, -530], [-136, -24], [-180, -6]], true); c.fill();
      c.fillStyle = IVA; rr(c, -136, -530, 300, 506, [4, 14, 14, 4]); c.fill();
      c.fillStyle = IVG; c.fillRect(-100, -470, 228, 6); rr(c, -100, -430, 228, 18, 4); c.fill(); rr(c, -100, -398, 160, 18, 4); c.fill(); c.fillRect(-100, -80, 228, 6);
      c.strokeStyle = IVG; c.lineWidth = 6; circle(c, 14, -250, 58); c.stroke(); c.lineWidth = 3; circle(c, 14, -250, 44); c.stroke();
      c.fillStyle = IVG; circle(c, 14, -250, 16); c.fill();
      poly(c, [[120, -26], [142, -26], [142, 34], [131, 20], [120, 34]], true); c.fill();
    },
    thesisTalk: function (c, R) {   // the thesis, and what to say about it
      c.fillStyle = mix(IVA, IVD, 0.35); poly(c, [[-230, -36], [150, -36], [150, -6], [-230, -6]], true); c.fill();
      c.fillStyle = IVC; c.fillRect(-224, -30, 368, 8);
      c.fillStyle = IVA; poly(c, [[-230, -36], [150, -36], [230, -110], [-150, -110]], true); c.fill();
      c.fillStyle = IVG; poly(c, [[-120, -84], [120, -84], [140, -94], [-100, -94]], true); c.fill();
      c.fillStyle = IVC; rr(c, -230, -545, 440, 280, 44); c.fill(); poly(c, [[-60, -268], [-10, -268], [-90, -170]], true); c.fill();
      label(c, "“", -170, -470, 150, IVA, 700, SERIF);
      for (var i = 0; i < 4; i++) { c.fillStyle = hex(IVD, 0.35); rr(c, -120, -470 + i * 46, i === 3 ? 170 : 290, 16, 8); c.fill(); }
    },
    openBook: function (c, R) {   // the results chapter, open
      function page(s) { c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(s * 140, -100, s * 290, -70); c.lineTo(s * 290, -470); c.quadraticCurveTo(s * 140, -500, 0, -460); c.closePath(); }
      c.fillStyle = mix(IVA, IVD, 0.3); c.beginPath(); c.moveTo(-300, -60); c.lineTo(300, -60); c.lineTo(300, -30); c.quadraticCurveTo(150, -60, 0, -20); c.quadraticCurveTo(-150, -60, -300, -30); c.closePath(); c.fill();
      c.fillStyle = IVC; page(-1); c.fill(); page(1); c.fill();
      c.strokeStyle = hex(IVD, 0.25); c.lineWidth = 3; line(c, 0, -460, 0, -60);
      [110, 190, 150, 250, 210].forEach(function (hh, i) { c.fillStyle = i === 3 ? IVA : hex(IVD, 0.55); c.fillRect(-250 + i * 46, -130 - hh, 30, hh); });
      c.fillStyle = hex(IVD, 0.6); c.fillRect(-260, -128, 240, 4);
      for (var k = 0; k < 14; k++) { var x = 40 + k * 16 + R() * 10, y = -150 - k * 18 + (R() - 0.5) * 60; c.fillStyle = hex(IVD, 0.55); circle(c, x, y, 7); c.fill(); }
      c.strokeStyle = IVA; c.lineWidth = 6; line(c, 36, -150, 270, -400);
    },
    tags: function (c, R) {   // ten hypotheses, pegged on two lines
      [-500, -290].forEach(function (yl, row) {
        c.strokeStyle = hex(IVC, 0.7); c.lineWidth = 4; c.beginPath(); c.moveTo(-310, yl); c.quadraticCurveTo(0, yl + 60, 310, yl); c.stroke();
        for (var i = 0; i < 5; i++) {
          var n = row * 5 + i + 1, x = -232 + i * 116, t = (x + 310) / 620, y = yl + 2 * t * (1 - t) * 60;
          c.save(); c.translate(x, y); c.rotate((R() - 0.5) * 0.16);
          card(c, -48, 12, 96, 124, 10, n === 4 ? IVA : IVC); c.fillStyle = IVG; rr(c, -8, -4, 16, 30, 3); c.fill();
          label(c, "H" + n, 0, 66, n === 10 ? 36 : 42, IVD, 800); c.fillStyle = hex(IVD, 0.3); rr(c, -28, 100, 56, 8, 4); c.fill();
          c.restore();
        }
      });
    },
    brief: function (c, R) {   // a one-page brief, and the answer in your words
      c.save(); c.translate(-60, -320); c.rotate(-0.05);
      card(c, -160, -220, 320, 420, 12, IVC); c.fillStyle = IVA; rr(c, -130, -186, 200, 26, 6); c.fill();
      for (var i = 0; i < 8; i++) { c.fillStyle = hex(IVD, 0.28); rr(c, -130, -130 + i * 36, i % 3 === 2 ? 160 : 250, 12, 6); c.fill(); }
      c.strokeStyle = IVG; c.lineWidth = 8; c.beginPath(); c.moveTo(-110, -150); c.lineTo(-110, -250); c.arc(-90, -250, 20, Math.PI, 0); c.lineTo(-70, -170); c.arc(-82, -170, 12, 0, Math.PI); c.lineTo(-94, -232); c.stroke();
      c.restore();
      c.fillStyle = IVA; c.beginPath(); c.ellipse(150, -150, 150, 100, 0, 0, TAU); c.fill(); poly(c, [[60, -80], [20, -10], [110, -66]], true); c.fill();
      label(c, "“ ”", 150, -118, 150, IVC, 700, SERIF);
    },
    quote: function (c, R) {   // the whole answer, word for word
      label(c, "“", -215, -450, 340, IVA, 700, SERIF); label(c, "”", 230, 0, 340, IVA, 700, SERIF);
      [260, 400, 360, 420, 260].forEach(function (w, i) { c.fillStyle = i === 2 ? IVG : hex(IVC, 0.85); rr(c, -w / 2 + (i ? 0 : 50), -440 + i * 62, w, 24, 12); c.fill(); });
    },
    armchairs: function (c, R) {   // two chairs, a plant, the work
      c.fillStyle = hex(IVC, 0.08); c.beginPath(); c.ellipse(0, -4, 300, 30, 0, 0, TAU); c.fill();
      function chair(x, s, col) {
        c.save(); c.translate(x, 0); c.scale(s, 1); c.fillStyle = col;
        rr(c, -140, -360, 70, 300, 34); c.fill(); rr(c, -140, -170, 220, 84, 30); c.fill();
        c.fillStyle = mix(col, IVD, 0.18); rr(c, -116, -232, 150, 46, 22); c.fill();
        c.fillStyle = mix(col, IVD, 0.45); rr(c, -124, -90, 16, 90, 6); c.fill(); rr(c, 50, -90, 16, 90, 6); c.fill(); c.restore();
      }
      chair(-150, 1, IVA); chair(150, -1, IVG);
      c.fillStyle = IVC; rr(c, -44, -210, 88, 12, 4); c.fill(); c.fillRect(-4, -200, 8, 200); c.fillRect(-30, -8, 60, 8);
      c.fillStyle = mix(IVC, IVA, 0.3); poly(c, [[-26, -270], [26, -270], [18, -210], [-18, -210]], true); c.fill();
      c.fillStyle = "#8fd19e"; [[-30, -330, -0.6], [0, -360, 0], [30, -330, 0.6], [-14, -300, -1.1], [16, -300, 1.1]].forEach(function (l) { c.save(); c.translate(0, -270); c.rotate(l[2]); c.beginPath(); c.ellipse(0, -46, 14, 46, 0, 0, TAU); c.fill(); c.restore(); });
    },
    lectern: function (c, R) {   // the podium
      c.fillStyle = hex("#000000", 0.3); c.beginPath(); c.ellipse(0, -4, 200, 20, 0, 0, TAU); c.fill();
      c.fillStyle = IVA; poly(c, [[-130, -350], [130, -350], [100, -24], [-100, -24]], true); c.fill();
      c.fillStyle = mix(IVA, IVD, 0.3); poly(c, [[-170, -390], [170, -390], [150, -340], [-150, -340]], true); c.fill();
      c.fillStyle = IVC; rr(c, -150, -24, 300, 24, 6); c.fill();
      c.fillStyle = IVC; c.save(); c.translate(-30, -392); c.rotate(-0.04); c.fillRect(-90, -10, 170, 12); c.restore();
      c.strokeStyle = IVG; c.lineWidth = 6; circle(c, 0, -200, 54); c.stroke(); c.fillStyle = IVG; circle(c, 0, -200, 20); c.fill();
      c.strokeStyle = IVC; c.lineWidth = 9; c.beginPath(); c.moveTo(110, -392); c.bezierCurveTo(130, -470, 60, -500, 30, -520); c.stroke();
      c.fillStyle = IVC; c.save(); c.translate(24, -526); c.rotate(-0.9); rr(c, -20, -36, 40, 62, 20); c.fill(); c.restore();
    },
    door: function (c, R) {   // walking in
      var g = c.createLinearGradient(0, -540, 0, 40); g.addColorStop(0, hex(IVG, 0.95)); g.addColorStop(1, hex(IVG, 0.6));
      c.fillStyle = hex(IVG, 0.22); poly(c, [[-130, 0], [130, 0], [300, 40], [-200, 40]], true); c.fill();
      c.fillStyle = g; c.fillRect(-130, -540, 260, 540);
      c.strokeStyle = IVC; c.lineWidth = 16; c.strokeRect(-138, -548, 276, 548);
      c.fillStyle = mix(IVA, IVD, 0.15); poly(c, [[-130, -540], [-270, -590], [-270, 50], [-130, 0]], true); c.fill();
      c.strokeStyle = hex(IVD, 0.25); c.lineWidth = 4; poly(c, [[-160, -500], [-245, -530], [-245, -320], [-160, -300]], true); c.stroke(); poly(c, [[-160, -250], [-245, -264], [-245, 0], [-160, -10]], true); c.stroke();
      c.fillStyle = IVG; circle(c, -236, -282, 13); c.fill();
    },
    laptop: function (c, R) {   // the interview, online
      c.fillStyle = mix(IVC, IVD, 0.45); rr(c, -380, -150, 760, 22, 6); c.fill(); c.fillRect(-340, -128, 16, 128); c.fillRect(324, -128, 16, 128);
      c.fillStyle = IVD; rr(c, -262, -540, 524, 340, 22); c.fill(); c.strokeStyle = IVC; c.lineWidth = 12; c.stroke();
      for (var i = 0; i < 4; i++) {
        var x = -236 + (i % 2) * 240, y = -516 + Math.floor(i / 2) * 140, you = i === 3;
        c.fillStyle = you ? IVA : hex(IVC, 0.12); rr(c, x, y, 230, 128, 12); c.fill();
        c.fillStyle = you ? IVD : hex(IVC, 0.7); circle(c, x + 115, y + 52, 24); c.fill(); c.beginPath(); c.arc(x + 115, y + 128, 50, Math.PI, TAU); c.fill();
      }
      c.fillStyle = IVC; poly(c, [[-300, -196], [300, -196], [340, -160], [-340, -160]], true); c.fill();
      c.fillStyle = mix(IVC, IVD, 0.3); rr(c, -60, -196, 120, 8, 4); c.fill();
      c.fillStyle = IVA; circle(c, 0, -236, 0); c.fill();
    }
  };
  function stage(ctx, R, o) {
    L.fillBg(ctx, o.bg[0], o.bg[1], 410, 860);
    L.caps(ctx, o.k, { x: X0, y: 118, w: X1 - X0, weight: 700, max: 21, min: 14, family: SANS, color: IVA, track: 0.28, lines: 1 });
    var y = L.text(ctx, o.title, { x: X0, y: 206, w: X1 - X0, weight: 800, max: 82, min: 40, family: SANS, color: IVC, lines: 3, lh: 1, track: -0.03 });
    y = L.text(ctx, o.sub, { x: X0, y: y + 40, w: X1 - X0, weight: 500, max: 28, min: 20, family: SANS, color: hex(IVC, 0.7), lines: 2, lh: 1.2 });
    var top = Math.max(y + 50, 440), floor = 1050, u = Math.min(1, (floor - top) / 570);
    var g = ctx.createLinearGradient(0, top - 60, 0, floor); g.addColorStop(0, hex(IVC, 0)); g.addColorStop(1, hex(IVC, 0.11));
    ctx.fillStyle = g; poly(ctx, [[350, top - 60], [480, top - 60], [720, floor], [110, floor]], true); ctx.fill();
    ctx.fillStyle = hex(IVC, 0.07); ctx.beginPath(); ctx.ellipse(415, floor, 330, 40, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(415, floor); ctx.scale(u, u); ctx.lineCap = "round"; ctx.lineJoin = "round"; STAGE[o.art](ctx, R); ctx.restore();
    L.imprint(ctx, X0, 1170, hex(IVC, 0.45));
  }
  var ROOMS = [["#43204c", "#12060f"], ["#4e1e33", "#14060c"], ["#2c2350", "#0b0818"]];
  [["dimhans-interview", "mic", "Interview  ·  DIMHANS", "Concepts to Say Out Loud", "215 questions a hospital panel asks, each with an answer"],
   ["manipal-viva", "panel", "Viva  ·  Manipal", "The Full Manipal Viva Sheet", "179 questions, every answer word for word"],
   ["dissertation", "thesis", "Interview  ·  Dissertation", "Your Dissertation", "The 30-second pitch, the scales and every why"],
   ["dissertation-spoken", "thesisTalk", "Interview  ·  Dissertation", "Dissertation: Answers to Say", "The 10 questions a panel asks"],
   ["dissertation-results", "openBook", "Dissertation", "Results Revision", "Your results, by the ten hypotheses"],
   ["dissertation-hypotheses", "tags", "Dissertation", "Ten Proposed Hypotheses", "Non-directional wording, mapped to the original seven"],
   ["interview-brief", "brief", "Interview  ·  Brief", "A Therapy Answer", "And a very short dissertation brief"],
   ["personality-viva", "quote", "Viva  ·  Personality", "Personality: the Whole Answer", "The Allport line, trait vs type and more"],
   ["therapy-style", "armchairs", "Interview  ·  Therapy", "Your Therapeutic Style", "14 techniques from your own sessions"],
   ["st-johns", "lectern", "Interview  ·  St John's", "St John's M.Clin.Psy", "The paper, the mocks and the panel"],
   ["jss-interview", "door", "Interview  ·  JSS Mysuru", "JSS Interview Prep", "Openers, the pushes and the fixes"],
   ["manipal-interview", "laptop", "Interview  ·  Manipal MAHE", "Manipal MAHE Interview", "And the departmental test, online"]
  ].forEach(function (b, i) {
    N.add(b[0], { draw: stage, art: b[1], k: b[2], title: b[3], sub: b[4], bg: ROOMS[i % 3] });
  });

  // ======================= 5. Exam strategy and mock debriefs: the marked-paper series =======================
  var MP = "#f7f2e8", MI = "#1b2130";
  function pen(ctx, R, col, lw, fn) {   // a hand-drawn pen line: two passes, a hair apart
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (var p = 0; p < 2; p++) { ctx.save(); ctx.translate((R() - 0.5) * 3, (R() - 0.5) * 3); ctx.beginPath(); fn(); ctx.stroke(); ctx.restore(); }
  }
  function cross(ctx, R, x, y, s, col) { pen(ctx, R, col, 6, function () { ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); }); }
  // art drawn in a 600 x 600 box centred on 0,0; o.acc is the pen (blue for strategy, red for the debriefs)
  var PAPER = {
    target: function (c, R, o) {   // what each entrance aims at
      [270, 216, 162, 108].forEach(function (r, i) { c.fillStyle = i % 2 ? MP : MI; circle(c, 0, 0, r); c.fill(); });
      c.fillStyle = o.acc; circle(c, 0, 0, 54); c.fill();
      [["CIP", -270, -270], ["IHBAS", 270, -270], ["RML", -270, 280], ["NIMHANS", 270, 280]].forEach(function (q) { label(c, q[0], q[1], q[2], 28, MI, 800, SANS, q[1] < 0 ? "left" : "right", 3); });
      [-2.36, -0.79, 2.36, 0.79].forEach(function (a, i) {   // one dart from each corner, each near the middle
        var tr = 18 + i * 7, tx = Math.cos(a) * tr, ty = Math.sin(a) * tr, ex = Math.cos(a) * 215, ey = Math.sin(a) * 215;
        c.strokeStyle = MP; c.lineWidth = 16; line(c, tx, ty, ex, ey); c.strokeStyle = o.acc; c.lineWidth = 8; line(c, tx, ty, ex, ey);
        c.fillStyle = o.acc; [-1, 1].forEach(function (s) { var px = Math.cos(a + s * 0.5) * 30, py = Math.sin(a + s * 0.5) * 30;
          poly(c, [[ex - Math.cos(a) * 46, ey - Math.sin(a) * 46], [ex + px * 0.2, ey + py * 0.2], [ex + Math.cos(a) * 10 + px, ey + Math.sin(a) * 10 + py]], true); c.fill(); });
        c.fillStyle = MP; circle(c, tx, ty, 6); c.fill();
      });
    },
    heat: function (c, R, o) {   // 34 topics, and the two holes
      var s = 84, g = 8, x0 = -(6 * s + 5 * g) / 2, gaps = [8, 27];
      for (var i = 0; i < 36; i++) {
        var x = x0 + (i % 6) * (s + g), y = x0 + Math.floor(i / 6) * (s + g);
        if (gaps.indexOf(i) >= 0) { c.save(); c.setLineDash([8, 8]); c.strokeStyle = hex(MI, 0.5); c.lineWidth = 3; rr(c, x + 3, y + 3, s - 6, s - 6, 10); c.stroke(); c.restore();
          pen(c, R, o.acc, 6, function () { c.ellipse(x + s / 2, y + s / 2, s * 0.72, s * 0.62, -0.2, 0, TAU); }); continue; }
        c.fillStyle = mix("#e9e2d2", o.acc, 0.12 + R() * 0.8); rr(c, x, y, s, s, 10); c.fill();
      }
    },
    clusters: function (c, R, o) {   // topic clusters, ringed
      [[-160, -170, 9], [130, -190, 7], [-50, 40, 10], [190, 110, 6], [-190, 210, 8]].forEach(function (k, j) {
        for (var i = 0; i < k[2]; i++) { var a = R() * TAU, r = Math.sqrt(R()) * 56; c.fillStyle = MI; circle(c, k[0] + Math.cos(a) * r, k[1] + Math.sin(a) * r * 0.8, 11); c.fill(); }
        pen(c, R, o.acc, 6, function () { c.ellipse(k[0], k[1], 96, 82, (R() - 0.5) * 0.6, 0, TAU); });
        label(c, String(j + 1), k[0] + 92, k[1] - 74, 44, o.acc, 400, "'Marker Felt'");
      });
    },
    ratings: function (c, R, o) {   // 100 questions, each rated
      var cols = ["#2f9e5b", "#e8a33a", "#d6342a"];
      for (var i = 0; i < 100; i++) {
        var x = -252 + (i % 10) * 56, y = -252 + Math.floor(i / 10) * 56, v = R();
        circle(c, x, y, 22);
        if (v < 0.42) { c.fillStyle = cols[0]; c.fill(); } else if (v < 0.72) { c.fillStyle = cols[1]; c.fill(); } else if (v < 0.9) { c.fillStyle = cols[2]; c.fill(); } else { c.strokeStyle = hex(MI, 0.4); c.lineWidth = 3; c.stroke(); }
      }
    },
    omr: function (c, R, o) {   // the answer sheet, marked
      card(c, -285, -300, 570, 600, 14, "#ffffff"); c.fillStyle = MI; rr(c, -285, -300, 570, 40, [14, 14, 0, 0]); c.fill();
      label(c, "ANSWER SHEET", 0, -279, 20, MP, 800, SANS, "center", 5);
      for (var i = 0; i < 16; i++) {
        var col = i < 8 ? -250 : 20, y = -205 + (i % 8) * 64, pick = Math.floor(R() * 4), miss = R() < 0.45, right = (pick + 1 + Math.floor(R() * 3)) % 4;
        label(c, String(i + 1), col + 14, y, 20, hex(MI, 0.6), 700);
        for (var b = 0; b < 4; b++) {
          var bx = col + 58 + b * 46; circle(c, bx, y, 16);
          if (b === pick) { c.fillStyle = MI; c.fill(); } else { c.strokeStyle = hex(MI, 0.45); c.lineWidth = 2.5; c.stroke(); label(c, "ABCD"[b], bx, y + 1, 14, hex(MI, 0.45), 700); }
        }
        if (miss) { cross(c, R, col + 58 + pick * 46, y, 18, o.acc); pen(c, R, o.acc, 5, function () { c.arc(col + 58 + right * 46, y, 24, 0, TAU); }); }
      }
    },
    cards9: function (c, R, o) {   // nine concepts, a question mark each
      for (var i = 0; i < 9; i++) {
        var x = -270 + (i % 3) * 190, y = -250 + Math.floor(i / 3) * 175, done = i === 1 || i === 5 || i === 6;
        c.save(); c.translate(x + 85, y + 70); c.rotate((R() - 0.5) * 0.1);
        card(c, -85, -70, 170, 140, 10, "#ffffff");
        if (done) { for (var j = 0; j < 3; j++) { c.fillStyle = hex(MI, 0.25); rr(c, -60, -36 + j * 26, j === 2 ? 70 : 110, 9, 4); c.fill(); } pen(c, R, o.acc, 8, function () { c.moveTo(18, 22); c.lineTo(36, 42); c.lineTo(70, -6); }); }
        else label(c, "?", 0, 4, 90, MI, 800);
        c.restore();
      }
    },
    notepad: function (c, R, o) {   // 14 questions, typed from memory
      card(c, -230, -300, 460, 600, 10, "#ffffff");
      c.fillStyle = hex("#9cc0e6", 0.5); for (var y = -200; y < 290; y += 34) c.fillRect(-230, y, 460, 2);
      c.fillStyle = hex(o.acc, 0.6); c.fillRect(-160, -300, 3, 600);
      for (var k = 0; k < 9; k++) { c.strokeStyle = MI; c.lineWidth = 6; c.beginPath(); c.arc(-190 + k * 48, -300, 14, Math.PI * 0.9, Math.PI * 2.1); c.stroke(); }
      for (var i = 0; i < 14; i++) {
        var y = -210 + i * 34;
        label(c, (i + 1) + ".", -172, y, 22, MI, 400, "Noteworthy", "right");
        pen(c, R, hex(MI, 0.75), 3, function () { c.moveTo(-140, y + 2); for (var x = -140; x < 120 - (i % 4) * 40; x += 8) c.lineTo(x, y + 2 + Math.sin(x * 0.2 + i) * 4); });
        if (i % 3 === 1) pen(c, R, o.acc, 5, function () { c.moveTo(150, y); c.lineTo(164, y + 12); c.lineTo(190, y - 16); });
      }
    },
    lens: function (c, R, o) {   // looking for the misses
      function rows(sc, ox, oy) {
        for (var r = 0; r < 12; r++) for (var b = 0; b < 4; b++) {
          var x = (-160 + b * 56) * sc + ox, y = (-260 + r * 46) * sc + oy; circle(c, x, y, 14 * sc);
          if ((r * 7 + b * 3) % 5 === 0) { c.fillStyle = MI; c.fill(); } else { c.strokeStyle = hex(MI, 0.4); c.lineWidth = 2.5 * sc; c.stroke(); }
        }
      }
      card(c, -230, -290, 330, 580, 12, "#ffffff"); rows(1, 0, 0);
      var lx = 40, ly = -40, lr = 170;
      c.save(); circle(c, lx, ly, lr); c.clip(); c.fillStyle = "#ffffff"; c.fill(); rows(2, -lx, -ly - 20);
      [[60, -90], [-50, 2], [120, 60]].forEach(function (q) { cross(c, R, lx + q[0] - 30, ly + q[1], 24, o.acc); });
      c.restore();
      c.strokeStyle = MI; c.lineWidth = 18; circle(c, lx, ly, lr); c.stroke();
      c.lineWidth = 36; line(c, lx + lr * 0.72, ly + lr * 0.72, lx + lr * 1.45, ly + lr * 1.45);
    },
    heatmap: function (c, R, o) {   // the holes that recur, by section
      var cols = 6, rows = 7, cw = 86, ch = 62, x0 = -(cols * cw) / 2 + 10, y0 = -230, hot = 3;
      for (var j = 0; j < cols; j++) { c.fillStyle = MI; rr(c, x0 + j * cw + 6, y0 - 50, cw - 12, 26, 6); c.fill(); }
      for (var r = 0; r < rows; r++) {
        c.fillStyle = hex(MI, 0.5); rr(c, x0 - 52, y0 + r * ch + 22, 36, 14, 7); c.fill();
        for (j = 0; j < cols; j++) { var v = j === hot ? 0.55 + R() * 0.45 : R() * 0.55; c.fillStyle = mix("#ece5d6", o.acc, v); c.fillRect(x0 + j * cw + 2, y0 + r * ch + 2, cw - 4, ch - 4); }
      }
      pen(c, R, o.acc, 6, function () { c.ellipse(x0 + hot * cw + cw / 2, y0 + rows * ch / 2 - 22, cw * 0.78, rows * ch / 2 + 50, 0.04, 0, TAU); });
    },
    stack: function (c, R, o) {   // the prep books, priced
      var B = [[520, "#2d4a7a"], [470, "#b5452f"], [540, "#d9a441"], [490, "#2f7d6d"], [510, "#6b6f7a"], [450, "#8c3b5a"]], y = 270;
      B.forEach(function (b, i) {
        var hh = 62, x = -b[0] / 2 + (R() - 0.5) * 40; y -= hh;
        c.fillStyle = b[1]; rr(c, x, y, b[0], hh - 4, 6); c.fill();
        c.fillStyle = "rgba(255,255,255,.75)"; rr(c, x + b[0] * 0.3, y + 22, b[0] * 0.4, 12, 6); c.fill();
        c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x + 26, y, 10, hh - 4); c.fillRect(x + b[0] - 36, y, 10, hh - 4);
      });
      c.strokeStyle = hex(MI, 0.7); c.lineWidth = 3; line(c, 150, y + 20, 200, -230);
      c.save(); c.translate(200, -230); c.rotate(0.3); c.fillStyle = "#fffaf0"; poly(c, [[-50, -40], [70, -40], [70, 40], [-50, 40], [-80, 0]], true); c.fill();
      c.strokeStyle = MI; c.lineWidth = 3; c.stroke(); c.fillStyle = MI; circle(c, -56, 0, 7); c.fill();
      label(c, "₹", 12, 2, 56, MI, 700); c.restore();
      pen(c, R, o.acc, 8, function () { c.moveTo(-250, y - 60); c.lineTo(-222, y - 30); c.lineTo(-170, y - 100); });
    },
    darts: function (c, R, o) {   // hits and misses
      [270, 200, 130, 60].forEach(function (r, i) { c.strokeStyle = MI; c.lineWidth = i === 3 ? 10 : 6; circle(c, 0, 0, r); c.stroke(); });
      c.fillStyle = MI; circle(c, 0, 0, 22); c.fill();
      for (var i = 0; i < 9; i++) { var a = R() * TAU, r = 30 + R() * 110; c.fillStyle = MI; circle(c, Math.cos(a) * r, Math.sin(a) * r, 11); c.fill(); }
      [[-0.6, 232], [2.2, 168], [3.6, 250], [1.1, 300]].forEach(function (m) {
        var x = Math.cos(m[0]) * m[1], y = Math.sin(m[0]) * m[1]; cross(c, R, x, y, 16, o.acc);
        pen(c, R, o.acc, 5, function () { c.arc(x, y, 34, 0, TAU); });
      });
    }
  };
  function marked(ctx, R, o) {
    L.fillBg(ctx, MP, "#e3dac8", 420, 500);
    ctx.strokeStyle = hex("#5a7aa6", 0.08); ctx.lineWidth = 1; for (var x = 20; x < W; x += 40) line(ctx, x, 0, x, H); for (var y = 20; y < H; y += 40) line(ctx, 0, y, W, y);
    L.caps(ctx, o.k, { x: X0, y: 118, w: X1 - X0, weight: 700, max: 21, min: 14, family: SANS, color: o.acc, track: 0.28, lines: 1 });
    var ty = L.text(ctx, o.title, { x: X0, y: 206, w: X1 - X0, weight: 800, max: 82, min: 40, family: SANS, color: MI, lines: 3, lh: 1, track: -0.03 });
    ty = L.text(ctx, o.sub, { x: X0, y: ty + 40, w: X1 - X0, weight: 500, max: 28, min: 20, family: SANS, color: hex(MI, 0.7), lines: 2, lh: 1.2 });
    var top = Math.max(ty + 46, 430), bot = 1090, u = Math.min(1, (bot - top) / 640);
    ctx.save(); ctx.translate(415, (top + bot) / 2); ctx.scale(u, u); ctx.lineCap = "round"; ctx.lineJoin = "round"; PAPER[o.art](ctx, R, o); ctx.restore();
    L.imprint(ctx, X0, 1170, hex(MI, 0.5));
  }
  var BLUE = "#2456c9", RED = "#d6342a";
  [["master-guide", "target", BLUE, "Exam strategy  ·  Amit Panwar", "Master Guide for Clinical Psychology", "What CIP, IHBAS, RML and NIMHANS actually test"],
   ["high-yield-gaps", "heat", BLUE, "Exam strategy  ·  PYQ-targeted", "High-Yield Gap Closer", "34 topics the past papers ask and the books skip"],
   ["nimhans-2026-paper", "clusters", BLUE, "Exam strategy  ·  NIMHANS", "NIMHANS 2026 Paper", "The topic clusters from your recall of 30 May"],
   ["ihbas-2024-topics", "ratings", RED, "Mock debrief  ·  IHBAS", "IHBAS 2024, Every Topic", "100 questions as 84 topics, rated by you"],
   ["jss-misses", "omr", RED, "Mock debrief  ·  JSS", "JSS Mock: Your 20 Misses", "Every miss taken apart, and why your pick pulled you"],
   ["missed-concepts", "cards9", RED, "Mock debrief  ·  NIMHANS", "The 9 Concepts You Asked About", "Right after the paper on 31 May"],
   ["recall-14", "notepad", RED, "Mock debrief  ·  Recall", "Your 14 Recall Questions", "The why page"],
   ["gap-analysis", "lens", RED, "Mock debrief  ·  Every paper", "Gap Analysis", "Every paper you've sat, every miss"],
   ["gap-map", "heatmap", RED, "Mock debrief  ·  Every paper", "Gap Map", "The holes that show up again and again"],
   ["books", "stack", RED, "Prep  ·  Books and coaching", "Entrance Books", "What each costs today, and whether you have it"],
   ["mocks", "darts", RED, "Mock debrief  ·  Weak spots", "Mock Debriefs", "Every weak spot, and exactly how to fix it"]
  ].forEach(function (b) {
    N.add(b[0], { draw: marked, art: b[1], acc: b[2], k: b[3], title: b[4], sub: b[5] });
  });

  // ======================= 6. Siblings of the Textbooks entrance covers: Amity, RML, SGT =======================
  // same palettes, type and art language as Textbooks' amity / rml-study-material / sgt-study-material, new compositions
  // the same book as in Textbooks, under the same key: its Textbooks cover
  function same(slug) { N.add(slug, { alias: slug }); }
  var AG = "#f3c35b", AC = "#fbf0d6";
  function rings(ctx, cx, cy, n, step) {
    for (var k = n; k >= 1; k--) { ctx.fillStyle = k % 2 ? hex(AG, 0.18 + k * 0.02) : "rgba(0,0,0,.18)"; circle(ctx, cx, cy, k * step); ctx.fill(); }
    var r = n * step; ctx.strokeStyle = hex(AC, 0.7); ctx.lineWidth = 2;
    line(ctx, cx - r - 30, cy, cx + r + 30, cy); line(ctx, cx, cy - r - 30, cx, cy + r + 30);
    for (var t = 0; t < 72; t++) { var a = t / 72 * TAU, l = t % 6 ? r * 0.03 : r * 0.07; line(ctx, cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), cx + Math.cos(a) * (r - 6 - l), cy + Math.sin(a) * (r - 6 - l)); }
    L.glowDot(ctx, cx, cy, step * 1.6, "#ffffff", 0.9);
  }
  var AMITY = {
    arrow: function (ctx, R) {   // the task: one arrow, home
      rings(ctx, 560, 820, 10, 42);
      var a = Math.atan2(820 - 520, 560 - 250), tx = 250, ty = 520;
      ctx.strokeStyle = AC; ctx.lineWidth = 9; line(ctx, tx, ty, 548, 808);
      for (var f = 0; f < 3; f++) [-1, 1].forEach(function (s) {
        var bx = tx + Math.cos(a) * (12 + f * 22), by = ty + Math.sin(a) * (12 + f * 22);
        ctx.strokeStyle = f === 1 ? AG : AC; ctx.lineWidth = 6; line(ctx, bx, by, bx - Math.cos(a + s * 0.7) * 38, by - Math.sin(a + s * 0.7) * 38);
      });
    },
    three: function (ctx, R) {   // the study pack: three targets
      [[250, 600, 4, 36], [560, 760, 6, 40], [300, 990, 3, 38]].forEach(function (t) { rings(ctx, t[0], t[1], t[2], t[3]); });
      ctx.save(); ctx.strokeStyle = hex(AC, 0.6); ctx.lineWidth = 4; ctx.setLineDash([2, 14]); ctx.lineCap = "round"; ctx.beginPath();
      ctx.moveTo(250, 600); ctx.quadraticCurveTo(420, 600, 560, 760); ctx.quadraticCurveTo(470, 930, 300, 990); ctx.stroke(); ctx.restore();
    },
    dial: function (ctx, R) {   // the syllabus: six sections round the dial
      var cx = 420, cy = 760; rings(ctx, cx, cy, 8, 40);
      for (var i = 0; i < 6; i++) {
        var a0 = -Math.PI / 2 + i * TAU / 6;
        if (i % 2 === 0) { ctx.fillStyle = hex(AG, 0.14); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 320, a0, a0 + TAU / 6); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = hex(AC, 0.55); ctx.lineWidth = 2; line(ctx, cx, cy, cx + Math.cos(a0) * 320, cy + Math.sin(a0) * 320);
        var am = a0 + TAU / 12; label(ctx, ["I", "II", "III", "IV", "V", "VI"][i], cx + Math.cos(am) * 262, cy + Math.sin(am) * 262, 38, AC, 700, SERIF);
      }
    }
  };
  function amitySib(ctx, R, o) {
    L.fillBg(ctx, "#8a5410", "#2a1603", 420, 720);
    AMITY[o.art](ctx, R);
    var y = L.text(ctx, o.title, { x: X0, y: 200, w: X1 - X0, weight: 700, max: 96, family: SERIF, color: AC, lines: 2, lh: 1 });
    L.caps(ctx, o.caps, { x: X0, y: y + 50, w: X1 - X0, weight: 600, max: 21, min: 14, family: SANS, color: AG, lines: 1 });
    L.imprint(ctx, X0, 1150, hex(AC, 0.6));
  }
  var RR = "#ff9aa2", RC = "#f8ece6", RI = "#3a0b10";
  function trace(ctx, R, yb, fr, ph, amp, spike) {
    ctx.beginPath();
    for (var x = 60; x <= 760; x += 2) {
      var y = yb + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 3.1 + ph) * amp * 0.5 + (R() - 0.5) * 4;
      if (spike != null && Math.abs(x - spike) < 10) y -= (10 - Math.abs(x - spike)) * 4.5;
      ctx[x === 60 ? "moveTo" : "lineTo"](x, y);
    }
    ctx.stroke();
  }
  var RML = {
    window: function (ctx, R) {   // the task: the traces, one stretch singled out
      var T = []; for (var c = 0; c < 11; c++) T.push([90 + c * 62, 0.03 + R() * 0.12, R() * 6, R() < 0.35 ? 300 + c * 30 : null]);
      T.forEach(function (t, c) { ctx.strokeStyle = hex(c % 3 ? RR : RC, 0.4); ctx.lineWidth = 2; trace(ctx, L.rng(c + 3), t[0], t[1], t[2], 10, t[3]); });
      ctx.save(); rr(ctx, 410, 200, 270, 360, 18); ctx.fillStyle = hex(RC, 0.08); ctx.fill(); ctx.clip();
      T.forEach(function (t, c) { ctx.strokeStyle = c % 3 ? RR : RC; ctx.lineWidth = 3; trace(ctx, L.rng(c + 3), t[0], t[1], t[2], 10, t[3]); }); ctx.restore();
      ctx.strokeStyle = RC; ctx.lineWidth = 5; rr(ctx, 410, 200, 270, 360, 18); ctx.stroke();
    },
    curve: function (ctx, R) {   // the 2020 merit list: 426 scores, sorted, and the cut
      for (var c = 0; c < 11; c++) { ctx.strokeStyle = hex(c % 3 ? RR : RC, 0.16); ctx.lineWidth = 2; trace(ctx, R, 90 + c * 62, 0.03 + R() * 0.12, R() * 6, 10, null); }
      var f = function (x) { var t = (x - 100) / 620; return 150 + 520 * Math.pow(t, 0.55) + (R() - 0.5) * 6; }, pts = [];
      for (var x = 100; x <= 720; x += 4) pts.push([x, f(x)]);
      ctx.fillStyle = hex(RR, 0.22); poly(ctx, pts.concat([[720, 740], [100, 740]]), true); ctx.fill();
      ctx.strokeStyle = RR; ctx.lineWidth = 4; poly(ctx, pts, false); ctx.stroke();
      ctx.save(); ctx.strokeStyle = RC; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); line(ctx, 80, 300, 740, 300); ctx.restore();
      label(ctx, "CUT-OFF", 736, 276, 22, RC, 700, SANS, "right", 3);
      ctx.fillStyle = RC; circle(ctx, 100, 150, 12); ctx.fill(); label(ctx, "360", 124, 150, 36, RC, 700, "'Gill Sans'", "left");
      ctx.fillStyle = RC; ctx.fillRect(80, 740, 660, 3);
    },
    nine: function (ctx, R) {   // the nine misses, one spike each, ringed
      for (var c = 0; c < 9; c++) {
        var yb = 110 + c * 72, sx = 150 + R() * 520;
        ctx.strokeStyle = hex(c % 3 ? RR : RC, 0.8); ctx.lineWidth = 2.4; trace(ctx, R, yb, 0.03 + R() * 0.1, R() * 6, 9, sx);
        ctx.strokeStyle = RC; ctx.lineWidth = 4; circle(ctx, sx, yb - 18, 30); ctx.stroke();
      }
    },
    score: function (ctx, R) {   // 364, settled
      for (var c = 0; c < 11; c++) { ctx.strokeStyle = hex(c % 3 ? RR : RC, 0.45); ctx.lineWidth = 2; trace(ctx, R, 90 + c * 62, 0.03 + R() * 0.12, R() * 6, 10, R() < 0.35 ? 300 + c * 30 : null); }
      L.setFont(ctx, 600, 270, "'Gill Sans'"); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = hex("#2a070c", 0.82); ctx.fillText("364", 410, 520); ctx.strokeStyle = RC; ctx.lineWidth = 5; ctx.strokeText("364", 410, 520);
      L.setFont(ctx, 600, 56, "'Gill Sans'"); ctx.fillStyle = RR; ctx.fillText("out of 400", 410, 620); ctx.textAlign = "left";
    }
  };
  function rmlSib(ctx, R, o) {
    L.fillBg(ctx, "#6b1520", "#1c0508", 400, 380);
    RML[o.art](ctx, R);
    ctx.fillStyle = "#f3e6df"; ctx.fillRect(0, 790, W, H - 790); L.rule(ctx, 0, 790, W, RR, 10);
    var yy = L.text(ctx, o.title, { x: X0, y: 896, w: X1 - X0, weight: 700, max: 76, family: "'Gill Sans'", color: RI, lines: 2, lh: 0.98 });
    L.caps(ctx, o.caps, { x: X0, y: yy + 46, w: X1 - X0, weight: 600, max: 22, min: 14, family: SANS, color: "#a3293a", lines: 1 });
    L.imprint(ctx, X0, 1160, hex(RI, 0.6));
  }
  function sgtPlan(ctx, R, o) {   // the climb, in six marked days
    var ink = "#1b1745", sun = "#ffc46b";
    L.fillBg(ctx, "#3a2f8f", "#0e0b2a", 260, 240);
    L.glowDot(ctx, 230, 230, 150, sun, 0.6); ctx.fillStyle = "#ffd28a"; circle(ctx, 230, 230, 44); ctx.fill();
    var peak = [560, 250], layers = ["#5b4fd1", "#4337a8", "#2f2680", "#1f185c"];
    layers.forEach(function (col, i) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 790);
      for (var x = 0; x <= W; x += 20) ctx.lineTo(x, 400 + i * 95 + Math.sin(x * 0.012 + i * 2 + 1) * 55 + Math.sin(x * 0.029 + i) * 20 - (i === 0 ? Math.max(0, 190 - Math.abs(x - peak[0]) * 0.75) : 0));
      ctx.lineTo(W, 790); ctx.closePath(); ctx.fill();
    });
    var path = L.catmull([[130, 760], [300, 690], [220, 600], [420, 540], [360, 440], [500, 380], [520, 300], [peak[0], peak[1] + 14]], 12, false);
    ctx.save(); ctx.strokeStyle = hex("#efeaff", 0.85); ctx.lineWidth = 5; ctx.setLineDash([2, 12]); ctx.lineCap = "round"; poly(ctx, path, false); ctx.stroke(); ctx.restore();
    for (var d = 0; d < 6; d++) {
      var p = path[Math.round((d + 1) / 6 * (path.length - 1))], last = d === 5;
      ctx.strokeStyle = "#efeaff"; ctx.lineWidth = 4; line(ctx, p[0], p[1], p[0], p[1] - (last ? 70 : 52));
      ctx.fillStyle = last ? sun : "#efeaff"; poly(ctx, [[p[0], p[1] - (last ? 70 : 52)], [p[0] + (last ? 48 : 36), p[1] - (last ? 58 : 43)], [p[0], p[1] - (last ? 44 : 34)]], true); ctx.fill();
      label(ctx, String(d + 1), p[0] - 18, p[1] - 20, 22, "#efeaff", 800);
    }
    ctx.fillStyle = "#f1edff"; ctx.fillRect(0, 790, W, H - 790); L.rule(ctx, 0, 790, W, sun, 10);
    var yy = L.text(ctx, o.title, { x: X0, y: 896, w: X1 - X0, weight: 700, max: 74, family: "Futura", color: ink, lines: 2, lh: 1 });
    L.caps(ctx, o.caps, { x: X0, y: yy + 46, w: X1 - X0, weight: 600, max: 22, min: 14, family: SANS, color: "#5b4fd1", lines: 1 });
    L.imprint(ctx, X0, 1160, hex(ink, 0.6));
  }
  same("amity");
  N.add("amity-task", { draw: amitySib, art: "arrow", title: "The Amity Task", caps: "One-page brief  ·  both campuses" });
  N.add("amity-study-pack", { draw: amitySib, art: "three", title: "Amity Study Pack", caps: "Topic patterns  ·  English and aptitude" });
  N.add("amity-syllabus", { draw: amitySib, art: "dial", title: "Amity Jaipur Syllabus", caps: "MA Clinical  ·  both years, topic by topic" });
  same("rml-study-material");
  N.add("rml-task", { draw: rmlSib, art: "window", title: "The RML Task", caps: "MA Clinical Psychology  ·  RCI  ·  GGSIPU" });
  N.add("rml-2020-cutoff", { draw: rmlSib, art: "curve", title: "RML 2020: Top Score and Cut-off", caps: "GGSIPU merit list  ·  all 426 candidates" });
  N.add("rml-2020-nine", { draw: rmlSib, art: "nine", title: "RML 2020: the Nine", caps: "The nine misses, with the why" });
  N.add("rml-2020-wrong", { draw: rmlSib, art: "score", title: "Your 364, Settled", caps: "RML 2020  ·  and the nine questions behind it" });
  same("sgt-study-material");
  N.add("sgt-plan", { draw: sgtPlan, title: "The 6-Day SGT Battle Plan", caps: "5 to 11 July  ·  one spine, day by day" });
})();
