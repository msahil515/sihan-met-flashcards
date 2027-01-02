/* The Notes app's covers: the subject shelves (the M.Clin.Psy course and the six study subjects). Kit: kit.js.
   Each book: its own art, colours and words. Books that are also in Textbooks wear that book's cover (o.alias). */
(function () {
  "use strict";
  var N = window.Notes, L = N.L, hex = L.hex, mix = L.mix, SANS = N.SANS, SERIF = N.SERIF, W = L.W;
  var TAU = Math.PI * 2;

  // ---------- small drawing helpers ----------
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function grid(ctx, b, step, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1;
    for (var x = b.x + (b.w % step) / 2; x <= b.x + b.w; x += step) line(ctx, x, b.y, x, b.y + b.h);
    for (var y = b.y; y <= b.y + b.h; y += step) line(ctx, b.x, y, b.x + b.w, y);
  }
  // a neuron: soma, branching dendrites (recursive), an axon with myelin and terminal buttons
  function neuron(ctx, R, x, y, s, color, glow) {
    ctx.strokeStyle = color; ctx.lineCap = "round";
    function branch(px, py, a, len, w, d) {
      if (d === 0 || len < 6) return;
      var nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len;
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + Math.cos(a + 0.3) * len * 0.5, py + Math.sin(a + 0.3) * len * 0.5, nx, ny); ctx.stroke();
      var k = R() < 0.35 ? 3 : 2;
      for (var i = 0; i < k; i++) branch(nx, ny, a + (R() - 0.5) * 1.3, len * (0.62 + R() * 0.18), w * 0.66, d - 1);
    }
    for (var i = 0; i < 7; i++) branch(x, y, Math.PI * 0.55 + i * 0.62 + (R() - 0.5) * 0.3, s * (0.32 + R() * 0.12), s * 0.05, 5);
    if (glow) L.glowDot(ctx, x, y, s * 0.55, glow, 0.5);
    ctx.fillStyle = color; circle(ctx, x, y, s * 0.11); ctx.fill();
    // the axon runs down-right, sheathed in myelin, to its terminals
    var ax = x, ay = y, a = 0.95, seg = s * 0.16;
    ctx.lineWidth = s * 0.025;
    for (var j = 0; j < 7; j++) {
      var nx = ax + Math.cos(a) * seg, ny = ay + Math.sin(a) * seg;
      line(ctx, ax, ay, nx, ny);
      if (j > 0 && j < 6) {
        ctx.save(); ctx.translate((ax + nx) / 2, (ay + ny) / 2); ctx.rotate(a); ctx.fillStyle = hex(color.length === 7 ? color : "#ffffff", 0.9);
        rr(ctx, -seg * 0.36, -s * 0.035, seg * 0.72, s * 0.07, s * 0.035); ctx.fill(); ctx.restore();
      }
      ax = nx; ay = ny; a += (R() - 0.5) * 0.25;
    }
    for (var t = 0; t < 4; t++) {
      var ta = a + (t - 1.5) * 0.45, tx = ax + Math.cos(ta) * s * 0.18, ty = ay + Math.sin(ta) * s * 0.18;
      ctx.lineWidth = s * 0.014; line(ctx, ax, ay, tx, ty); ctx.fillStyle = color; circle(ctx, tx, ty, s * 0.022); ctx.fill();
    }
  }
  // an inkblot: soft blobs mirrored about a vertical axis
  function inkblot(ctx, R, cx, cy, s, color) {
    ctx.fillStyle = color;
    var blobs = [];
    for (var i = 0; i < 26; i++) {
      var a = R() * TAU, r = Math.pow(R(), 0.7) * s;
      blobs.push([Math.abs(Math.cos(a) * r * 0.9) + 6, Math.sin(a) * r * 1.15, s * (0.06 + R() * 0.2)]);
    }
    for (var k = 0; k < 40; k++) blobs.push([R() * s * 1.05 + 4, (R() - 0.5) * s * 2.2, 3 + R() * 9]);
    [-1, 1].forEach(function (sd) {
      blobs.forEach(function (bl) {
        ctx.beginPath();
        for (var t = 0; t <= 24; t++) {
          var aa = t / 24 * TAU, wob = 1 + Math.sin(aa * 3 + bl[0]) * 0.18 + Math.cos(aa * 5 + bl[1]) * 0.1;
          var px = cx + sd * bl[0] + Math.cos(aa) * bl[2] * wob, py = cy + bl[1] + Math.sin(aa) * bl[2] * wob;
          t ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.fill();
      });
    });
  }
  function bell(x) { return Math.exp(-x * x / 2); }

  // ======================= M.Clin.Psy course (gold) =======================
  N.add("mclinpsy-syllabus", { layout: "top", bg: ["#3a2a0a", "#0d0902"], ink: "#fbf1d6", acc: "#f2c14e",
    kicker: "M.Clin.Psy  ·  RCI", title: "The Syllabus, Paper by Paper", sub: "Six papers, unit by unit, the 21 core tests and the marks",
    foot: "Master in Clinical Psychology, DIMHANS", art: function (ctx, R, b, o) {
      // six columns of unit blocks: the six theory papers
      var n = 6, gw = 82, gap = 22, x0 = (W - (n * gw + (n - 1) * gap)) / 2, base = b.y + b.h - 30;
      ctx.fillStyle = hex(o.acc, 0.25); ctx.fillRect(60, base + 8, W - 120, 4);
      for (var i = 0; i < n; i++) {
        var units = 5 + Math.floor(R() * 4), bh = Math.min(46, (b.h - 120) / 9), x = x0 + i * (gw + gap);
        for (var u = 0; u < units; u++) {
          var y = base - (u + 1) * (bh + 8);
          ctx.fillStyle = u === units - 1 ? o.acc : hex(mix("#f2c14e", "#7a5a12", u / units), 0.55 + 0.45 * (u / units));
          rr(ctx, x, y, gw, bh, 8); ctx.fill();
        }
        ctx.fillStyle = hex(o.ink, 0.8); L.setFont(ctx, 700, 30, SERIF); ctx.textAlign = "center";
        ctx.fillText(["I", "II", "III", "IV", "V", "VI"][i], x + gw / 2, base + 52); ctx.textAlign = "left";
      }
    } });

  N.add("mclinpsy-y1p1", { layout: "top", bg: ["#2a1d3a", "#0b0712"], ink: "#f6f0ff", acc: "#f2c14e",
    kicker: "M.Clin.Psy  ·  Year 1 Paper I", title: "Essay Answers: Psychosocial Foundations", sub: "All 12 units as long and short essays",
    foot: "Plan line, diagram to draw, facts to quote", art: function (ctx, R, b, o) {
      // ruled answer-book pages, a margin line and the essay's headings as gold bars
      var x0 = 110, w = W - 220, y0 = b.y + 20, h = b.h - 40;
      ctx.fillStyle = "#f3ead8"; rr(ctx, x0, y0, w, h, 14); ctx.fill();
      ctx.strokeStyle = "rgba(60,90,160,.28)"; ctx.lineWidth = 2;
      for (var y = y0 + 46; y < y0 + h - 16; y += 30) line(ctx, x0 + 16, y, x0 + w - 16, y);
      ctx.strokeStyle = "rgba(200,60,60,.55)"; line(ctx, x0 + 82, y0 + 10, x0 + 82, y0 + h - 10);
      for (var yy = y0 + 46, i = 0; yy < y0 + h - 40; yy += 30, i++) {
        var head = i % 5 === 0, len = head ? w * (0.32 + R() * 0.2) : w * (0.45 + R() * 0.38);
        ctx.fillStyle = head ? o.acc : "rgba(40,30,60,.38)";
        rr(ctx, x0 + (head ? 96 : 110), yy - (head ? 20 : 14), Math.min(len, w - 130), head ? 16 : 8, 4); ctx.fill();
      }
    } });

  N.add("mclinpsy-y1p2", { layout: "top", bg: ["#0f2f2a", "#04110f"], ink: "#eefaf5", acc: "#6fe0b8",
    kicker: "M.Clin.Psy  ·  Year 1 Paper II", title: "Essay Answers: Psychiatry", sub: "All 6 units, ICD-11 first, drugs to forensic",
    foot: "Plan line, diagram to draw, facts to quote", art: function (ctx, R, b, o) {
      // a capsule over four EEG-like traces: the disorders and their treatment
      var cy = b.y + b.h * 0.5, lanes = 4, gap = Math.min(110, b.h / 4.6);
      for (var k = 0; k < lanes; k++) {
        var ly = cy + (k - (lanes - 1) / 2) * gap, f = 30 + k * 9, ph = R() * 6;
        ctx.strokeStyle = hex(o.acc, 0.35 + 0.18 * k); ctx.lineWidth = 3 + k; ctx.lineJoin = "round"; ctx.beginPath();
        for (var x = 40; x <= W - 40; x += 5) {
          var t = (x - 40) / (W - 80), spike = Math.abs(t - (0.2 + 0.2 * k)) < 0.012 ? 2.4 : 1;
          var yv = ly + Math.sin(t * f + ph) * gap * 0.28 * spike * (0.6 + 0.4 * Math.sin(t * 5 + k));
          if (x === 40) ctx.moveTo(x, yv); else ctx.lineTo(x, yv);
        }
        ctx.stroke();
      }
      ctx.save(); ctx.translate(W / 2, cy - 10); ctx.rotate(-0.5);
      var cw = 300, ch = 120;
      ctx.fillStyle = "#eefaf5"; rr(ctx, -cw / 2, -ch / 2, cw / 2, ch, ch / 2); ctx.fill();
      ctx.fillStyle = o.acc; rr(ctx, 0, -ch / 2, cw / 2, ch, ch / 2); ctx.fill();
      ctx.fillRect(0, -ch / 2, ch / 2, ch);
      ctx.fillStyle = "#eefaf5"; ctx.fillRect(-ch / 2 + 10, -ch / 2, ch / 2 - 10, ch);
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(-3, -ch / 2, 6, ch);
      ctx.restore();
    } });

  N.add("mclinpsy-y1p3", { layout: "top", bg: ["#1b2340", "#080b18"], ink: "#eef1fb", acc: "#f2b84b",
    kicker: "M.Clin.Psy  ·  Year 1 Paper III", title: "Essay Answers: Statistics and Research", sub: "All 6 units, with worked problems",
    foot: "Plan line, steps to show, formulas to quote", art: function (ctx, R, b, o) {
      // a histogram of scores under a normal curve, the upper tail shaded: the rejection region
      var base = b.y + b.h * 0.86, x0 = 70, x1 = W - 70, mid = (x0 + x1) / 2, sd = (x1 - x0) / 6.4, peak = b.h * 0.66;
      function nrm(x) { var z = (x - mid) / sd; return Math.exp(-z * z / 2); }
      var bw = (x1 - x0) / 15;
      for (var i = 0; i < 15; i++) {
        var cx = x0 + bw * (i + 0.5), hgt = peak * nrm(cx) * (0.82 + R() * 0.3);
        ctx.fillStyle = hex("#eef1fb", 0.1 + 0.08 * (i % 2)); rr(ctx, cx - bw / 2 + 3, base - hgt, bw - 6, hgt, 4); ctx.fill();
      }
      var cut = mid + sd * 1.645;
      ctx.fillStyle = hex(o.acc, 0.55); ctx.beginPath(); ctx.moveTo(cut, base);
      for (var x = cut; x <= x1; x += 4) ctx.lineTo(x, base - peak * nrm(x));
      ctx.lineTo(x1, base); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = o.acc; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.beginPath();
      for (var x2 = x0; x2 <= x1; x2 += 4) { var y2 = base - peak * nrm(x2); if (x2 === x0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2); }
      ctx.stroke();
      ctx.strokeStyle = hex("#eef1fb", 0.7); ctx.lineWidth = 3; line(ctx, x0 - 20, base, x1 + 20, base);
      ctx.setLineDash([10, 10]); line(ctx, cut, base, cut, base - peak * 0.95); ctx.setLineDash([]);
      ctx.fillStyle = "#eef1fb"; L.setFont(ctx, 600, 34, SANS); ctx.fillText("p < .05", cut + 18, base - peak * 0.62);
    } });

  N.add("mclinpsy-y2p1", { layout: "top", bg: ["#2b1433", "#0c0510"], ink: "#f8eefb", acc: "#ee8fd2",
    kicker: "M.Clin.Psy  ·  Year 2 Paper I", title: "Essay Answers: Brain and Behaviour", sub: "Biological determinants and neuropsychology",
    foot: "Plan line, diagram to draw, facts to quote", art: function (ctx, R, b, o) {
      // a myelinated neuron, and along the foot the action potential it fires
      neuron(ctx, R, b.x + b.w * 0.3, b.y + b.h * 0.3, Math.min(470, b.h * 0.92), "#f8eefb", o.acc);
      var base = b.y + b.h * 0.9, x0 = 60, x1 = W - 60, rest = base - 10, top = base - b.h * 0.34, k = x0 + (x1 - x0) * 0.42;
      ctx.strokeStyle = hex("#f8eefb", 0.35); ctx.lineWidth = 2; ctx.setLineDash([8, 10]); line(ctx, x0, rest, x1, rest); ctx.setLineDash([]);
      ctx.strokeStyle = o.acc; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(x0, rest);
      ctx.lineTo(k - 40, rest); ctx.lineTo(k - 14, rest - 26); ctx.lineTo(k, top); ctx.lineTo(k + 26, rest + 30);
      ctx.quadraticCurveTo(k + 70, rest + 44, k + 130, rest + 6); ctx.lineTo(x1, rest); ctx.stroke();
      ctx.fillStyle = "#f8eefb"; L.setFont(ctx, 600, 30, SANS); ctx.fillText("-70 mV", x1 - 120, rest - 16);
    } });

  N.add("mclinpsy-y2p2", { layout: "top", bg: ["#3a0f14", "#120406"], ink: "#fdf0ec", acc: "#ff8a7a",
    kicker: "M.Clin.Psy  ·  Year 2 Paper II", title: "Essay Answers: Behavioral Medicine", sub: "Stress, illness and the psychologist in the ward",
    foot: "Plan line, diagram to draw, facts to quote", art: function (ctx, R, b, o) {
      // a heart outline with the ECG trace running through it: the mind and the body's systems
      var cx = W / 2, cy = b.y + b.h * 0.46, s = Math.min(420, b.h * 0.8);
      ctx.strokeStyle = hex("#fdf0ec", 0.9); ctx.lineWidth = 7; ctx.lineJoin = "round"; ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.42);
      ctx.bezierCurveTo(cx - s * 0.95, cy - s * 0.15, cx - s * 0.5, cy - s * 0.85, cx, cy - s * 0.38);
      ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.85, cx + s * 0.95, cy - s * 0.15, cx, cy + s * 0.42); ctx.stroke();
      var base = cy + s * 0.02, x0 = 50, x1 = W - 50, q = cx - 30;
      ctx.strokeStyle = o.acc; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, base);
      ctx.lineTo(q - 150, base); ctx.quadraticCurveTo(q - 125, base - 34, q - 100, base);
      ctx.lineTo(q - 40, base); ctx.lineTo(q - 22, base + 26); ctx.lineTo(q + 4, base - s * 0.5);
      ctx.lineTo(q + 30, base + 52); ctx.lineTo(q + 48, base);
      ctx.lineTo(q + 110, base); ctx.quadraticCurveTo(q + 150, base - 60, q + 190, base); ctx.lineTo(x1, base); ctx.stroke();
      ctx.fillStyle = hex("#fdf0ec", 0.8); L.setFont(ctx, 600, 30, SANS); ctx.fillText("HPA · SAM · immune", 60, b.y + b.h * 0.93);
    } });

  N.add("mclinpsy-y2p3", { layout: "top", bg: ["#10304a", "#050f19"], ink: "#eef5fb", acc: "#f2b660",
    kicker: "M.Clin.Psy  ·  Year 2 Paper III", title: "Essay Answers: Psychotherapy and Counseling", sub: "Every therapy, its technique and its evidence",
    foot: "Plan line, diagram to draw, facts to quote", art: function (ctx, R, b, o) {
      // two armchairs facing each other, with the talk between them: the therapy room
      var floor = b.y + b.h * 0.78, s = Math.min(230, b.h * 0.42);
      function chair(x, dir) { // dir 1 = faces right (back on the left), -1 = faces left
        ctx.beginPath();
        ctx.moveTo(x, floor); ctx.lineTo(x, floor - s * 1.35);                         // back post
        ctx.quadraticCurveTo(x + dir * s * 0.12, floor - s * 1.5, x + dir * s * 0.24, floor - s * 1.32);
        ctx.lineTo(x + dir * s * 0.26, floor - s * 0.6);                               // back cushion
        ctx.lineTo(x + dir * s * 1.0, floor - s * 0.6);                                // seat
        ctx.lineTo(x + dir * s * 1.0, floor);                                          // front leg
        ctx.moveTo(x + dir * s * 0.1, floor - s * 0.85); ctx.lineTo(x + dir * s * 0.95, floor - s * 0.85); // armrest
        ctx.lineTo(x + dir * s * 0.95, floor - s * 0.6);
        ctx.stroke();
      }
      ctx.strokeStyle = hex("#eef5fb", 0.9); ctx.lineWidth = 7; ctx.lineJoin = "round"; ctx.lineCap = "round";
      chair(70, 1); chair(W - 70, -1);
      ctx.strokeStyle = hex("#eef5fb", 0.35); ctx.lineWidth = 3; line(ctx, 40, floor + 6, W - 40, floor + 6);
      // the conversation: a dotted arc across, and a warm arc back
      ctx.strokeStyle = o.acc; ctx.lineWidth = 6; ctx.setLineDash([2, 16]);
      ctx.beginPath(); ctx.moveTo(70 + s * 0.6, floor - s * 1.1); ctx.quadraticCurveTo(W / 2, floor - s * 2.1, W - 70 - s * 0.6, floor - s * 1.1); ctx.stroke();
      ctx.setLineDash([]); ctx.strokeStyle = hex("#f2b660", 0.75); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(W - 70 - s * 0.7, floor - s * 0.95); ctx.quadraticCurveTo(W / 2, floor - s * 1.6, 70 + s * 0.7, floor - s * 0.95); ctx.stroke();
      ctx.fillStyle = hex("#eef5fb", 0.8); L.setFont(ctx, 600, 30, SANS); ctx.fillText("alliance · technique · evidence", 60, b.y + b.h * 0.93);
    } });

  N.add("mclinpsy-oldpapers", { layout: "top", bg: ["#3b2a17", "#150d05"], ink: "#f8efe0", acc: "#e0533d",
    kicker: "M.Clin.Psy  ·  Old papers", title: "Old M.Phil Papers with Model Answers", sub: "18 real papers, every question answered",
    foot: "Sit it, then mark yourself", art: function (ctx, R, b, o) {
      // a fanned stack of question papers; the top one ruled with questions, marked 70 and ticked in red
      var cx = W / 2, cy = b.y + b.h * 0.5, ph = b.h * 0.86, pw = Math.min(470, ph / 1.28);
      [-0.16, 0.09, -0.03].forEach(function (a, i) {
        ctx.save(); ctx.translate(cx + (i - 1) * 26, cy); ctx.rotate(a);
        ctx.fillStyle = i === 2 ? "#f8efe0" : hex("#f8efe0", 0.35 + i * 0.2); rr(ctx, -pw / 2, -ph / 2, pw, ph, 10); ctx.fill();
        if (i === 2) {
          ctx.fillStyle = "#3b2a17"; L.setFont(ctx, 700, 24, SERIF);
          ctx.fillText("QUESTION PAPER", -pw / 2 + 40, -ph / 2 + 58);
          ctx.strokeStyle = hex("#3b2a17", 0.55); ctx.lineWidth = 3;
          for (var k = 0; k < 9; k++) {
            var y = -ph / 2 + 104 + k * 40, x0 = -pw / 2 + 40;
            if (k % 3 === 0) { ctx.fillStyle = "#3b2a17"; L.setFont(ctx, 700, 22, SANS); ctx.fillText(["I.", "II.", "III."][k / 3], x0, y + 8); }
            line(ctx, x0 + 46, y, (k < 2 ? pw / 2 - 124 : pw / 2 - 40) - (k % 3) * 46, y);
          }
          ctx.strokeStyle = o.acc; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(pw / 2 - 62, -ph / 2 + 112, 44, 0, TAU); ctx.stroke();
          ctx.fillStyle = o.acc; L.setFont(ctx, 700, 38, SANS); ctx.textAlign = "center"; ctx.fillText("70", pw / 2 - 62, -ph / 2 + 125); ctx.textAlign = "left";
          ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath();
          ctx.moveTo(-pw / 2 + 60, ph / 2 - 92); ctx.lineTo(-pw / 2 + 92, ph / 2 - 60); ctx.lineTo(-pw / 2 + 150, ph / 2 - 130); ctx.stroke();
        }
        ctx.restore();
      });
    } });

  N.add("mclinpsy-icd11", { layout: "top", bg: ["#0d3b4f", "#041219"], ink: "#eef8fb", acc: "#5ad1e6",
    kicker: "M.Clin.Psy  ·  ICD-11", title: "ICD-11 Clinical Notes", sub: "Criteria, duration, specifiers, differentials",
    foot: "Follows WHO's CDDR (2024)", art: function (ctx, R, b, o) {
      // a hand of revision cards: code, then the notes' colour-coded boxes
      var ch = Math.min(b.h * 0.72, 430), cw = ch * 0.68, px = W / 2, py = b.y + b.h * 0.98;
      [["6B40", "#c792ea"], ["6B20", "#7ee0a1"], ["6A20", "#5ad1e6"], ["6A70", "#ffb340"]].forEach(function (c, i) {
        ctx.save(); ctx.translate(px, py); ctx.rotate((i - 1.5) * 0.27); ctx.translate(-cw / 2, -ch - 40);
        ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 26; ctx.shadowOffsetX = -8;
        ctx.fillStyle = "#f7f3ea"; rr(ctx, 0, 0, cw, ch, 20); ctx.fill();
        ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0;
        ctx.fillStyle = c[1]; rr(ctx, 16, 16, cw - 32, ch * 0.2, 12); ctx.fill();
        ctx.fillStyle = "#0b2430"; L.setFont(ctx, 800, ch * 0.13, SANS); ctx.fillText(c[0], 30, 16 + ch * 0.15);
        ["#4f97ea", "#f0a03c", "#a875e6", "#45b56d", "#e0625a"].forEach(function (col, k) {
          ctx.fillStyle = col; rr(ctx, 20, ch * (0.28 + k * 0.125), cw - 40, ch * 0.1, 8); ctx.fill();
        });
        ctx.restore();
      });
    } });

  N.add("mclinpsy-adult-adhd", { layout: "top", bg: ["#123a5a", "#061424"], ink: "#eef7ff", acc: "#ffb45e",
    kicker: "M.Clin.Psy  ·  6A05", title: "Adult ADHD", sub: "What to ask, how to write it, what to rule out",
    foot: "ICD-11, in coloured boxes", art: function (ctx, R, b, o) {
      // a to-do list: one line done, the rest left part way, and attention wandering off the page
      var w = b.w * 0.56, h = Math.min(b.h * 0.92, w * 1.3), x = b.x + b.w * 0.06, y = b.y + (b.h - h) / 2, p = w * 0.11, s = w * 0.12;
      ctx.fillStyle = "#f6f1e4"; rr(ctx, x, y, w, h, 22); ctx.fill();
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ["#3fae6a", "#4a90e2", "#e39a2d", "#9a66d6", "#dd5a50"].forEach(function (c, i) {
        var ry = y + h * (0.14 + i * 0.18), full = w - p * 2 - s - p * 0.6, lx = x + p + s + p * 0.6;
        ctx.strokeStyle = c; ctx.lineWidth = 7; rr(ctx, x + p, ry - s / 2, s, s, 8); ctx.stroke();
        if (!i) { ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + p + s * 0.22, ry); ctx.lineTo(x + p + s * 0.45, ry + s * 0.25); ctx.lineTo(x + p + s * 0.95, ry - s * 0.45); ctx.stroke(); }
        ctx.strokeStyle = hex(c, 0.22); ctx.lineWidth = 18; line(ctx, lx, ry, lx + full, ry);
        ctx.strokeStyle = c; line(ctx, lx, ry, lx + full * [1, 0.55, 0.3, 0.42, 0.12][i], ry);
      });
      var sx = x + w * 0.74, sy = y + h * 0.32, ex = b.x + b.w * 0.9, ey = b.y + b.h * 0.2;
      ctx.strokeStyle = o.acc; ctx.lineWidth = 8; ctx.setLineDash([3, 20]); ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(sx + w * 0.5, sy + h * 0.05, b.x + b.w * 0.98, y + h * 0.95, b.x + b.w * 0.82, y + h * 0.78);
      ctx.bezierCurveTo(b.x + b.w * 0.68, y + h * 0.58, b.x + b.w * 0.99, y + h * 0.5, ex, ey); ctx.stroke(); ctx.setLineDash([]);
      L.glowDot(ctx, ex, ey, w * 0.2, o.acc, 0.6); ctx.fillStyle = o.acc; circle(ctx, ex, ey, w * 0.05); ctx.fill();
    } });

  N.add("mclinpsy-seasonal", { layout: "top", bg: ["#24406b", "#0a1226"], ink: "#f2f7ff", acc: "#ffc861",
    kicker: "M.Clin.Psy  ·  6A80.4", title: "Seasonal Affective Disorder", sub: "The same low mood, the same months, every year",
    foot: "ICD-11, in coloured boxes", art: function (ctx, R, b, o) {
      // the year as a ring of 12 months: cold blue ones with snow, warm ones, and a low sun in the middle
      var cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.min(b.w, b.h) * 0.47, k = r * 0.62;
      var col = ["#3f74c9", "#5b93dd", "#8fbfe6", "#a9d6a0", "#e8d06a", "#ffb64a", "#ff9a3c", "#f58a3e", "#e0875a", "#b98a8f", "#7f86b8", "#4f78c4"];
      col.forEach(function (c, i) {
        var a = -Math.PI / 2 + (i - 0.5) * Math.PI / 6, g = 0.035;
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, a + g, a + Math.PI / 6 - g); ctx.arc(cx, cy, k, a + Math.PI / 6 - g * 1.5, a + g * 1.5, true); ctx.closePath(); ctx.fill();
      });
      ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round"; ctx.lineWidth = Math.max(3, r * 0.018);
      [11, 0, 1].forEach(function (i) {
        var a = -Math.PI / 2 + i * Math.PI / 6, x = cx + Math.cos(a) * (r + k) / 2, y = cy + Math.sin(a) * (r + k) / 2, s = r * 0.11;
        for (var j = 0; j < 3; j++) { var t = j * Math.PI / 3 + a; line(ctx, x - Math.cos(t) * s, y - Math.sin(t) * s, x + Math.cos(t) * s, y + Math.sin(t) * s); }
      });
      L.glowDot(ctx, cx, cy, k * 0.95, o.acc, 0.55); ctx.fillStyle = o.acc; circle(ctx, cx, cy, k * 0.34); ctx.fill();
      ctx.strokeStyle = o.acc; ctx.lineWidth = r * 0.035;
      for (var n = 0; n < 12; n++) { var t = n * Math.PI / 6; line(ctx, cx + Math.cos(t) * k * 0.46, cy + Math.sin(t) * k * 0.46, cx + Math.cos(t) * k * 0.62, cy + Math.sin(t) * k * 0.62); }
    } });

  N.add("mclinpsy-perception", { layout: "top", bg: ["#2a1b4a", "#0c0718"], ink: "#f5f0ff", acc: "#ffb45e",
    kicker: "M.Clin.Psy  ·  Fish, chapter 3", title: "Distortions, Illusions & Hallucinations", sub: "Tell them apart, with clinical examples",
    foot: "Every type, in coloured boxes", art: function (ctx, R, b, o) {
      // one coat on a door, three ways: too big, turned into a man, and a man with no coat at all
      var dw = b.w * 0.27, dh = Math.min(b.h * 0.86, dw * 2.3), y = b.y + (b.h - dh) / 2;
      function coat(x, y, s, c) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - s * 0.12, y); ctx.lineTo(x + s * 0.12, y); ctx.lineTo(x + s * 0.42, y + s * 0.2);
        ctx.lineTo(x + s * 0.5, y + s * 1.05); ctx.lineTo(x + s * 0.34, y + s * 1.07); ctx.lineTo(x + s * 0.32, y + s * 1.5); ctx.lineTo(x - s * 0.32, y + s * 1.5);
        ctx.lineTo(x - s * 0.34, y + s * 1.07); ctx.lineTo(x - s * 0.5, y + s * 1.05); ctx.lineTo(x - s * 0.42, y + s * 0.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 4; line(ctx, x, y + s * 0.1, x, y + s * 1.5);
      }
      ["#6cb2ff", "#ffb45e", "#ff8a82"].forEach(function (c, i) {
        var x = b.x + b.w * (0.18 + i * 0.32), l = x - dw / 2;
        ctx.fillStyle = hex(c, 0.16); rr(ctx, l, y, dw, dh, 12); ctx.fill(); ctx.strokeStyle = hex(c, 0.8); ctx.lineWidth = 5; ctx.stroke();
        ctx.save(); rr(ctx, l, y, dw, dh, 12); ctx.clip();
        if (i === 0) coat(x, y + dh * 0.12, dw * 1.12, c);
        if (i === 1) { coat(x, y + dh * 0.32, dw * 0.72, c); ctx.setLineDash([10, 9]); ctx.strokeStyle = c; ctx.lineWidth = 5; circle(ctx, x, y + dh * 0.23, dw * 0.15); ctx.stroke(); ctx.setLineDash([]); }
        if (i === 2) { ctx.setLineDash([10, 9]); ctx.strokeStyle = c; ctx.lineWidth = 5; circle(ctx, x, y + dh * 0.23, dw * 0.15); ctx.stroke();
          rr(ctx, x - dw * 0.27, y + dh * 0.33, dw * 0.54, dh * 0.34, 26); ctx.stroke(); line(ctx, x - dw * 0.13, y + dh * 0.67, x - dw * 0.13, y + dh * 0.94); line(ctx, x + dw * 0.13, y + dh * 0.67, x + dw * 0.13, y + dh * 0.94); ctx.setLineDash([]); }
        ctx.restore();
      });
    } });

  N.add("mclinpsy-pathways", { layout: "top", bg: ["#10233f", "#050b16"], ink: "#eef5ff", acc: "#ff8787",
    kicker: "M.Clin.Psy  ·  Brain", title: "Dopamine & Other Brain Pathways", sub: "Eight systems, drawn, with their drugs and disorders",
    foot: "Every pathway, in coloured boxes", art: function (ctx, R, b, o) {
      // the side view from the notes, with the four dopamine pathways lit up
      var s = Math.min(b.w * 0.94 / 460, b.h * 0.96 / 410);
      ctx.save(); ctx.translate(b.x + b.w / 2 - 260 * s, b.y + b.h / 2 - 231 * s); ctx.scale(s, s);
      ctx.fillStyle = "rgba(160,200,255,.08)"; ctx.strokeStyle = "rgba(190,215,255,.6)"; ctx.lineWidth = 2.6;
      ["M36 205C28 110 120 28 255 26C395 24 486 110 484 200C484 244 446 262 404 256C376 252 352 240 340 226L286 230C262 236 250 246 222 244C190 242 160 252 124 252C74 252 40 240 36 205Z",
        "M286 230C280 255 268 285 280 314C288 336 310 346 314 368L322 436L358 436L354 352C366 325 358 290 344 226",
        "M356 288C384 262 452 262 472 296C480 330 440 356 404 354C380 352 362 336 356 326"].forEach(function (d) { var p = new Path2D(d); ctx.fill(p); ctx.stroke(p); });
      ctx.lineCap = "round"; ctx.lineWidth = 7;
      [["#ff8787", "M298 262C270 284 210 262 178 226", 298, 262, 178, 226], ["#74b8ff", "M298 262C330 80 190 70 100 116", 298, 262, 100, 116],
        ["#69db7c", "M322 246C318 205 290 176 214 176", 322, 246, 214, 176], ["#e599f7", "M246 222C240 236 234 246 226 260", 246, 222, 226, 260]].forEach(function (q) {
        ctx.strokeStyle = q[0]; ctx.shadowColor = q[0]; ctx.shadowBlur = 22; ctx.stroke(new Path2D(q[1])); ctx.shadowBlur = 0;
        L.glowDot(ctx, q[4], q[5], 34, q[0], 0.8); ctx.fillStyle = q[0]; circle(ctx, q[2], q[3], 9); ctx.fill(); ctx.fillStyle = "#fff"; circle(ctx, q[4], q[5], 6); ctx.fill();
      });
      ctx.restore();
    } });

  N.add("mclinpsy-workup", { layout: "panel", bg: ["#13454a", "#061a1d"], panel: "#f3ead8", rule: "#e7a83e", ink: "#0f3337", acc: "#b5651d",
    kicker: "M.Clin.Psy  ·  The case", title: "Case Workup Kit", sub: "History, MSE and your five records", art: function (ctx, R, b, o) {
      // a head in profile drawn as the lines of a case record
      var pts = L.head(150, 70, 560, false);
      ctx.save(); L.poly(ctx, pts, true); ctx.clip();
      for (var y = 60; y < 800; y += 22) { ctx.fillStyle = hex("#f3ead8", y % 110 === 82 ? 0.5 : 0.16); ctx.fillRect(0, y, W, y % 110 === 82 ? 4 : 2); }
      ctx.restore();
      ctx.strokeStyle = "#f3ead8"; ctx.lineWidth = 4; L.poly(ctx, pts, false); ctx.stroke();
      // the five records: tabs along the right
      ["History", "MSE", "Tests", "Formulation", "Plan"].forEach(function (t, i) {
        var y = 150 + i * 106; ctx.fillStyle = i === 1 ? "#e7a83e" : hex("#f3ead8", 0.12); rr(ctx, 560, y, 200, 76, 14); ctx.fill();
        ctx.fillStyle = i === 1 ? "#0f3337" : "#f3ead8"; L.setFont(ctx, 600, 26, SANS); ctx.fillText(t, 582, y + 48);
      });
    } });

  N.add("mclinpsy-casewriting", { layout: "top", bg: ["#5a2a1a", "#1d0b06"], ink: "#fff3e6", acc: "#ffc46b",
    kicker: "M.Clin.Psy  ·  The case sheet", title: "Case Writing Practice", sub: "What to ask, how to write it, then try it yourself",
    foot: "In the DIMHANS form's order", art: function (ctx, R, b, o) {
      // a ruled case sheet: a struck-out line with the better one under it, and a pen still writing
      var w = b.w * 0.62, h = Math.min(b.h * 0.94, w * 1.25), x = b.x + b.w * 0.08, y = b.y + (b.h - h) / 2, p = w * 0.1;
      ctx.fillStyle = "#fbf5e9"; rr(ctx, x, y, w, h, 20); ctx.fill();
      ctx.strokeStyle = hex("#4a6fa5", 0.28); ctx.lineWidth = 2;
      for (var i = 1; i < 9; i++) line(ctx, x + p * 0.5, y + h * i / 9, x + w - p * 0.5, y + h * i / 9);
      ctx.strokeStyle = hex("#d0503c", 0.5); line(ctx, x + p * 1.3, y + 8, x + p * 1.3, y + h - 8);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      function scrawl(row, to, c) {
        var yy = y + h * row / 9 - 9, sx = x + p * 1.7, ex = x + p * 1.7 + (w - p * 2.5) * to;
        ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx, yy);
        for (var t = sx; t < ex; t += 9) ctx.lineTo(t, yy - (R() < 0.16 ? 0 : R() * 20));
        ctx.stroke(); return [ex, yy];
      }
      scrawl(1, 0.55, "#1f3350"); var s = scrawl(3, 0.7, hex("#1f3350", 0.4));
      ctx.strokeStyle = "#d0503c"; ctx.lineWidth = 7; line(ctx, x + p * 1.5, s[1] - 6, s[0] + 10, s[1] - 12);
      scrawl(4, 0.92, "#1b8a43"); scrawl(5, 0.8, "#1b8a43"); var e = scrawl(7, 0.72, "#1f3350");
      ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(-0.85);
      ctx.fillStyle = "#3a3a42"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, -15); ctx.lineTo(34, 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = o.acc; rr(ctx, 34, -17, w * 0.62, 34, 9); ctx.fill(); ctx.fillStyle = hex("#000000", 0.18); ctx.fillRect(34, 5, w * 0.6, 12); ctx.restore();
    } });

  N.add("mclinpsy-tests", { layout: "top", bg: ["#f6efe2", "#e6dccb"], ink: "#1d1b19", acc: "#c2412d",
    kicker: "M.Clin.Psy  ·  Test cards", title: "The 21 Core Tests", sub: "What each one measures, how it is given and scored",
    foot: "From the WAIS to the Rorschach", art: function (ctx, R, b, o) {
      inkblot(ctx, R, W / 2, b.y + b.h / 2, Math.min(b.h * 0.42, 250), "#1d1b19");
      ctx.globalCompositeOperation = "source-atop"; L.glowDot(ctx, W / 2, b.y + b.h * 0.42, 160, "#c2412d", 0.55); ctx.globalCompositeOperation = "source-over";
    } });

  N.add("mclinpsy-spm", { layout: "top", bg: ["#0f3a4a", "#05131b"], ink: "#eefaff", acc: "#ffb340",
    kicker: "M.Clin.Psy  \u00b7  Core test 2", title: "Raven's SPM", sub: "How to give it, score it and write it up",
    foot: "A1 to E12, in coloured boxes", art: function (ctx, R, b, o) {
      // a made-up 3 by 3 pattern (not one from the test): the dots grow across and the colour changes down, last piece missing
      var s = Math.min(b.w, b.h) * 0.94, g = s * 0.045, c = (s - g * 2) / 3, x0 = b.x + (b.w - s) / 2, y0 = b.y + (b.h - s) / 2;
      var col = ["#7fd6e8", "#9be7a8", "#ffb340"];
      for (var r = 0; r < 3; r++) for (var k = 0; k < 3; k++) {
        var x = x0 + k * (c + g), y = y0 + r * (c + g);
        ctx.beginPath(); ctx.roundRect(x, y, c, c, c * 0.14);
        if (r === 2 && k === 2) {
          L.glowDot(ctx, x + c / 2, y + c / 2, c * 0.7, o.acc, 0.4);
          ctx.setLineDash([c * 0.09, c * 0.07]); ctx.strokeStyle = o.acc; ctx.lineWidth = c * 0.035; ctx.stroke(); ctx.setLineDash([]);
        } else {
          ctx.fillStyle = hex("#eefaff", 0.09); ctx.fill();
          ctx.fillStyle = col[r]; circle(ctx, x + c / 2, y + c / 2, c * (0.13 + k * 0.1)); ctx.fill();
        }
      }
    } });

  N.add("mclinpsy-vsms", { layout: "top", bg: ["#3a2a5c", "#140d24"], ink: "#f6f0ff", acc: "#ffc857",
    kicker: "M.Clin.Psy  \u00b7  Adaptive behaviour", title: "VSMS", sub: "How to give it, score it and write it up",
    foot: "Birth to 15 years, in coloured boxes", art: function (ctx, R, b, o) {
      // the 8 areas as 8 columns of steps, each filled up to a different height like a child's profile
      var col = ["#7fd6e8", "#9be7a8", "#ffc857", "#ff9f7a", "#c9a2ff", "#7fb2ff", "#f48fb8", "#e3e36b"], up = [6, 7, 5, 3, 5, 4, 6, 4];
      var w = b.w * 0.92, g = w * 0.022, c = (w - g * 7) / 8, n = 8, h = b.h * 0.94, v = (h - g * (n - 1)) / n, x0 = b.x + (b.w - w) / 2, y0 = b.y + (b.h - h) / 2 + h;
      for (var i = 0; i < 8; i++) for (var k = 0; k < n; k++) {
        ctx.beginPath(); ctx.roundRect(x0 + i * (c + g), y0 - (k + 1) * v - k * g, c, v, Math.min(c, v) * 0.22);
        ctx.fillStyle = k < up[i] ? hex(col[i], 0.5 + 0.5 * (k + 1) / up[i]) : hex("#f6f0ff", 0.08); ctx.fill();
      }
    } });

  N.add("mclinpsy-scales", { layout: "top", bg: ["#2a1b4a", "#0d0819"], ink: "#f4efff", acc: "#ffd166",
    kicker: "M.Clin.Psy  ·  Rating scales", title: "Rating Scale Cards", sub: "All 31 scales in your PDF, how to give and score each",
    foot: "HAM-D to CIWA-B, in coloured boxes", art: function (ctx, R, b, o) {
      // a severity gauge: coloured bands from mild to severe, ticks, and a needle
      var cx = b.x + b.w / 2, r = Math.min(b.w * 0.42, b.h * 0.62), cy = b.y + b.h / 2 + r * 0.42;
      ctx.lineCap = "butt"; ctx.lineWidth = r * 0.24;
      ["#69db7c", "#c0eb75", "#ffd166", "#ff9f5a", "#ff6b6b"].forEach(function (c, i) {
        ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * (1 + i / 5) + 0.02, Math.PI * (1 + (i + 1) / 5) - 0.02); ctx.stroke();
      });
      ctx.strokeStyle = hex("#f4efff", 0.7);
      for (var i = 0; i <= 20; i++) {
        var a = Math.PI * (1 + i / 20), q = i % 5 ? 0.76 : 0.69; ctx.lineWidth = i % 5 ? 3 : 6;
        line(ctx, cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q);
      }
      var t = Math.PI * 1.66; ctx.strokeStyle = "#f4efff"; ctx.lineCap = "round"; ctx.lineWidth = 12;
      line(ctx, cx, cy, cx + Math.cos(t) * r * 0.66, cy + Math.sin(t) * r * 0.66);
      L.glowDot(ctx, cx, cy, r * 0.3, o.acc, 0.6); ctx.fillStyle = o.acc; circle(ctx, cx, cy, r * 0.085); ctx.fill();
    } });

  N.add("mclinpsy-viva", { layout: "top", bg: ["#123b33", "#04140f"], ink: "#eef7f1", acc: "#ffb340",
    kicker: "M.Clin.Psy  ·  Viva", title: "Viva Practice", sub: "Say it out loud, then check",
    foot: "Every paper and every case", art: function (ctx, R, b, o) {
      // the examiner's question bubble (a big ?) and the answer bubble ruled with spoken lines, facing each other
      var qx = W * 0.36, qy = b.y + b.h * 0.33, qr = Math.min(b.h * 0.26, 150);
      ctx.fillStyle = o.acc; ctx.beginPath(); ctx.ellipse(qx, qy, qr * 1.25, qr, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(qx - qr * 0.55, qy + qr * 0.8); ctx.lineTo(qx - qr * 1.05, qy + qr * 1.35); ctx.lineTo(qx - qr * 0.05, qy + qr * 0.96); ctx.fill();
      ctx.fillStyle = "#123b33"; L.setFont(ctx, 800, qr * 1.25, SERIF); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("?", qx, qy + qr * 0.06); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      var ax = W * 0.62, ay = b.y + b.h * 0.7, aw = qr * 2.7, ah = qr * 1.5;
      ctx.fillStyle = hex("#eef7f1", 0.94); rr(ctx, ax - aw / 2, ay - ah / 2, aw, ah, 36); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ax + aw * 0.28, ay + ah / 2 - 4); ctx.lineTo(ax + aw * 0.42, ay + ah / 2 + qr * 0.5); ctx.lineTo(ax + aw * 0.1, ay + ah / 2 - 4); ctx.fill();
      ctx.strokeStyle = hex("#123b33", 0.7); ctx.lineWidth = 9; ctx.lineCap = "round";
      [0.78, 0.62, 0.7].forEach(function (f, i) { line(ctx, ax - aw * 0.38, ay - ah * 0.22 + i * ah * 0.22, ax - aw * 0.38 + aw * f * 0.76, ay - ah * 0.22 + i * ah * 0.22); });
      ctx.strokeStyle = "#30d158"; ctx.lineWidth = 11; ctx.beginPath();
      ctx.moveTo(ax + aw * 0.3, ay - ah * 0.05); ctx.lineTo(ax + aw * 0.36, ay + ah * 0.08); ctx.lineTo(ax + aw * 0.47, ay - ah * 0.2); ctx.stroke();
    } });

  N.add("mclinpsy-therapy", { layout: "top", bg: ["#2b2a4c", "#0e0d1f"], ink: "#f1efff", acc: "#7fd1b9",
    kicker: "M.Clin.Psy  ·  Therapy kit", title: "Therapy Kit", sub: "Session plans and your 5 records",
    foot: "CBT, behaviour, child and family work", art: function (ctx, R, b, o) {
      // two chairs facing each other across a low table with the session plan on a clipboard
      var cy = b.y + b.h * 0.62, s = Math.min(b.h * 0.2, 120);
      function chair(x, dir) {
        ctx.fillStyle = hex(o.acc, 0.9); rr(ctx, x - s * 0.7, cy - s * 0.15, s * 1.4, s * 0.55, 22); ctx.fill();
        rr(ctx, x + dir * s * 0.45, cy - s * 1.25, s * 0.38, s * 1.35, 20); ctx.fill();
        ctx.strokeStyle = hex(o.acc, 0.9); ctx.lineWidth = 12; ctx.lineCap = "round";
        line(ctx, x - s * 0.55, cy + s * 0.4, x - s * 0.55, cy + s * 0.95); line(ctx, x + s * 0.55, cy + s * 0.4, x + s * 0.55, cy + s * 0.95);
      }
      chair(W * 0.22, -1); chair(W * 0.78, 1);
      ctx.fillStyle = hex("#f1efff", 0.18); rr(ctx, W * 0.38, cy + s * 0.25, W * 0.24, s * 0.16, 8); ctx.fill();
      var cx = W / 2, bw = s * 1.5, bh = s * 1.9, by = cy - bh - s * 0.05;
      ctx.fillStyle = hex("#f1efff", 0.95); rr(ctx, cx - bw / 2, by, bw, bh, 18); ctx.fill();
      ctx.fillStyle = "#2b2a4c"; rr(ctx, cx - bw * 0.2, by - s * 0.12, bw * 0.4, s * 0.24, 10); ctx.fill();
      ctx.strokeStyle = hex("#2b2a4c", 0.55); ctx.lineWidth = 8; ctx.lineCap = "round";
      for (var i = 0; i < 4; i++) {
        var ly = by + bh * (0.28 + i * 0.17);
        ctx.strokeStyle = hex("#2b2a4c", 0.55); line(ctx, cx - bw * 0.18, ly, cx + bw * 0.34, ly);
        ctx.strokeStyle = i < 3 ? "#30d158" : hex("#2b2a4c", 0.3); ctx.lineWidth = 9; ctx.beginPath();
        ctx.moveTo(cx - bw * 0.38, ly); ctx.lineTo(cx - bw * 0.32, ly + s * 0.07); ctx.lineTo(cx - bw * 0.24, ly - s * 0.08); ctx.stroke(); ctx.lineWidth = 8;
      }
      L.glowDot(ctx, cx, by + bh * 0.45, 170, o.acc, 0.25);
    } });

  N.add("mclinpsy-thesis", { layout: "top", bg: ["#123a46", "#061419"], ink: "#eef8f8", acc: "#f5c451",
    kicker: "M.Clin.Psy  ·  Thesis kit", title: "Thesis Kit", sub: "Topic, papers, SPSS and the RCI layout",
    foot: "From topic to bound copy", art: function (ctx, R, b, o) {
      // three hardbound copies (RCI asks for three) with a bar chart standing on top
      var base = b.y + b.h - 30, bw = W * 0.58, bx = (W - bw) / 2, bh = Math.min(b.h * 0.12, 70);
      var cols = ["#f5c451", "#7fd1c7", "#eef8f8"];
      for (var i = 0; i < 3; i++) {
        var y = base - (i + 1) * (bh + 6), x = bx + (i === 1 ? 18 : i === 2 ? -10 : 0);
        ctx.fillStyle = cols[i]; rr(ctx, x, y, bw, bh, 10); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(x + bw * 0.08, y + bh * 0.3, bw * 0.05, bh * 0.4); ctx.fillRect(x + bw * 0.87, y + bh * 0.3, bw * 0.05, bh * 0.4);
        ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(x + bw * 0.25, y + bh * 0.42, bw * 0.5, bh * 0.16);
      }
      var top = base - 3 * (bh + 6) - 14, cw = bw * 0.8, cx = (W - cw) / 2, ch = Math.min(top - b.y - 30, b.h * 0.5);
      var hs = [0.42, 0.68, 0.55, 0.92], n = hs.length, gap = cw / n;
      ctx.strokeStyle = hex("#eef8f8", 0.55); ctx.lineWidth = 7; ctx.lineCap = "round";
      line(ctx, cx - 10, top, cx + cw + 10, top); line(ctx, cx - 10, top, cx - 10, top - ch);
      hs.forEach(function (h, k) {
        ctx.fillStyle = k === n - 1 ? o.acc : hex("#7fd1c7", 0.9);
        rr(ctx, cx + k * gap + gap * 0.18, top - ch * h, gap * 0.64, ch * h - 6, 10); ctx.fill();
      });
      ctx.strokeStyle = o.acc; ctx.lineWidth = 9; ctx.beginPath();
      hs.forEach(function (h, k) { var px = cx + k * gap + gap * 0.5, py = top - ch * h - 26; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      ctx.stroke();
      L.glowDot(ctx, cx + (n - 0.5) * gap, top - ch * hs[n - 1] - 26, 120, o.acc, 0.3);
    } });

  N.add("mclinpsy-rules", { layout: "top", bg: ["#2c2f36", "#0c0d10"], ink: "#f3f1ec", acc: "#ff9f43",
    kicker: "M.Clin.Psy  ·  Course rules", title: "Course Rules", sub: "What RCI leaves out",
    foot: "Attendance, cases, pass marks, resits", art: function (ctx, R, b, o) {
      // the rule sheet (ticked lines) with the 80% attendance ring beside it
      var s = Math.min(b.h * 0.34, 200), px = W * 0.3, py = b.y + b.h * 0.5, pw = s * 1.5, ph = s * 2;
      ctx.fillStyle = hex("#f3f1ec", 0.94); rr(ctx, px - pw / 2, py - ph / 2, pw, ph, 22); ctx.fill();
      ctx.fillStyle = hex("#2c2f36", 0.85); rr(ctx, px - pw * 0.2, py - ph / 2 - 16, pw * 0.4, 40, 12); ctx.fill();
      ctx.lineCap = "round";
      for (var i = 0; i < 5; i++) {
        var ly = py - ph * 0.3 + i * ph * 0.15, ok = i !== 3;
        ctx.strokeStyle = ok ? "#30d158" : o.acc; ctx.lineWidth = 9; ctx.beginPath();
        if (ok) { ctx.moveTo(px - pw * 0.36, ly); ctx.lineTo(px - pw * 0.3, ly + 9); ctx.lineTo(px - pw * 0.2, ly - 10); }
        else { ctx.moveTo(px - pw * 0.35, ly - 9); ctx.lineTo(px - pw * 0.22, ly + 9); ctx.moveTo(px - pw * 0.22, ly - 9); ctx.lineTo(px - pw * 0.35, ly + 9); }
        ctx.stroke();
        ctx.strokeStyle = hex("#2c2f36", 0.6); ctx.lineWidth = 8;
        line(ctx, px - pw * 0.1, ly, px + pw * (0.36 - (i % 2) * 0.12), ly);
      }
      var rx = W * 0.7, ry = b.y + b.h * 0.42, rr0 = s * 0.62;
      ctx.lineWidth = s * 0.16; ctx.strokeStyle = hex("#f3f1ec", 0.16); circle(ctx, rx, ry, rr0); ctx.stroke();
      ctx.strokeStyle = o.acc; ctx.beginPath(); ctx.arc(rx, ry, rr0, -Math.PI / 2, -Math.PI / 2 + TAU * 0.8); ctx.stroke();
      ctx.fillStyle = "#f3f1ec"; L.setFont(ctx, 800, s * 0.36, SANS); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("80%", rx, ry + 2); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      L.glowDot(ctx, rx, ry - rr0, 90, o.acc, 0.3);
      ctx.fillStyle = hex("#f3f1ec", 0.85); L.setFont(ctx, 700, s * 0.17, SANS); ctx.textAlign = "center";
      ctx.fillText("50% to pass", rx, ry + rr0 + s * 0.42); ctx.textAlign = "left";
    } });

  N.add("mclinpsy-proforma", { layout: "top", bg: ["#0f4a3c", "#04150f"], ink: "#effaf4", acc: "#ffd23f",
    kicker: "M.Clin.Psy  ·  DIMHANS", title: "The IDD Proforma in Kannada", sub: "What to say, ask next and write",
    foot: "All 7 pages, in the form's order", art: function (ctx, R, b, o) {
      // the form's seven pages, fanned out, the top one with tick boxes and "magu" (child)
      var h = b.h * 0.9, w = h * 0.72, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      for (var i = 6; i >= 0; i--) {
        ctx.save(); ctx.translate(cx - b.w * 0.1 + i * b.w * 0.045, cy); ctx.rotate((i - 1.5) * 0.045);
        ctx.fillStyle = i ? hex("#effaf4", 0.75 - i * 0.09) : "#fdfbf3"; rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
        ctx.strokeStyle = "rgba(4,21,15,.45)"; ctx.lineWidth = 3; ctx.stroke();
        if (!i) {
          ctx.fillStyle = "#0f4a3c"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; L.setFont(ctx, 700, h * 0.17, "'Kannada Sangam MN'");
          ctx.fillText("ಮಗು", 0, -h * 0.32); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
          for (var k = 0; k < 5; k++) {
            var y = -h * 0.14 + k * h * 0.12, s = h * 0.055;
            ctx.strokeStyle = "#0f4a3c"; ctx.lineWidth = 5; rr(ctx, -w * 0.38, y, s, s, 5); ctx.stroke();
            ctx.strokeStyle = "rgba(15,74,60,.45)"; ctx.lineWidth = 7; line(ctx, -w * 0.24, y + s / 2, w * (k % 2 ? 0.2 : 0.36), y + s / 2);
            if (k < 3) { ctx.strokeStyle = "#d9480f"; ctx.lineWidth = 8; line(ctx, -w * 0.375, y + s * 0.45, -w * 0.345, y + s * 0.85); line(ctx, -w * 0.345, y + s * 0.85, -w * 0.29, y - s * 0.15); }
          }
        }
        ctx.restore();
      }
    } });

  N.add("mclinpsy-kannada", { layout: "panel", bg: ["#c8102e", "#5c0614"], panel: "#ffd23f", rule: "#c8102e", ink: "#3a0710", acc: "#c8102e",
    kicker: "M.Clin.Psy  ·  Karnataka", title: "Kannada Phrasebook", sub: "History, MSE and the test room", art: function (ctx, R, b, o) {
      // speech bubbles with Kannada letters
      var bubbles = [[230, 250, 170, "ಕನ್ನಡ"], [540, 420, 150, "ನಮಸ್ಕಾರ"], [260, 600, 120, "ಹೇಗಿದ್ದೀರಾ?"]];
      bubbles.forEach(function (bb, i) {
        ctx.fillStyle = i === 0 ? "#ffd23f" : hex("#ffffff", 0.94);
        ctx.beginPath(); ctx.ellipse(bb[0], bb[1], bb[2] * 1.45, bb[2] * 0.82, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bb[0] + (i === 1 ? 60 : -60), bb[1] + bb[2] * 0.6); ctx.lineTo(bb[0] + (i === 1 ? 120 : -130), bb[1] + bb[2] * 1.05);
        ctx.lineTo(bb[0] + (i === 1 ? 10 : -10), bb[1] + bb[2] * 0.75); ctx.fill();
        ctx.fillStyle = "#3a0710"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        L.setFont(ctx, 700, Math.min(bb[2] * 0.62, 2.6 * bb[2] / Math.max(bb[3].length * 0.42, 1)), "'Kannada Sangam MN'");
        ctx.fillText(bb[3], bb[0], bb[1] + 4); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      });
    } });

  N.add("mclinpsy-books", { layout: "top", bg: ["#22324a", "#080d16"], ink: "#f2f4f8", acc: "#ff9f6b",
    kicker: "M.Clin.Psy  ·  The reading list", title: "The Books, Paper by Paper", sub: "Latest editions, checked for every paper",
    art: function (ctx, R, b, o) {
      // a shelf of spines
      var x = 70, base = b.y + b.h - 40, cols = ["#ff9f6b", "#f2c14e", "#7cc4a8", "#8fb3ff", "#e2768c", "#c9b7ff", "#f2f4f8", "#5fa8d3"];
      ctx.fillStyle = "#3a2a1c"; ctx.fillRect(40, base, W - 80, 22);
      while (x < W - 90) {
        var w = 38 + R() * 34, h = b.h * (0.5 + R() * 0.38), c = cols[Math.floor(R() * cols.length)], lean = x > W - 200 && R() < 0.5;
        ctx.save(); ctx.translate(x, base); if (lean) ctx.rotate(-0.18);
        ctx.fillStyle = c; ctx.fillRect(0, -h, w, h);
        ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(0, -h + 18, w, 8); ctx.fillRect(0, -30, w, 8);
        ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(3, -h, 4, h);
        ctx.restore(); x += w + 4 + (lean ? 26 : 0);
      }
    } });

  // ======================= Biopsych (red) =======================
  N.add("biopsychology", { layout: "panel", bg: ["#5a1408", "#160401"], cx: 300, cy: 300, panel: "#f6e6da", rule: "#e8553a", ink: "#4a1307", acc: "#c0462d",
    kicker: "Core notes", title: "Biopsychology & Neuroscience", sub: "Neurons, the brain, neurotransmitters and the senses", art: function (ctx, R, b, o) {
      neuron(ctx, R, 300, 300, 520, "#ffb199", "#ff6a3d");
    } });
  N.add("pinel-figures", { layout: "top", bg: ["#f7efe4", "#eadfcd"], ink: "#3b1a10", acc: "#c0462d",
    kicker: "Pinel & Barnes  ·  Full depth", title: "The Diagram Atlas", sub: "Every figure in Pinel, drawn out and explained", art: function (ctx, R, b, o) {
      // an atlas plate: a neuron with numbered leader lines
      neuron(ctx, R, 330, b.y + b.h * 0.42, Math.min(460, b.h * 0.95), "#3b1a10", null);
      var tags = [[150, 0.12], [610, 0.2], [640, 0.52], [140, 0.66], [560, 0.86]];
      tags.forEach(function (t, i) {
        var ty = b.y + b.h * t[1], tx = t[0], ax = 330 + (tx < 330 ? -60 : 70), ay = b.y + b.h * 0.42 + (t[1] - 0.42) * 120;
        ctx.strokeStyle = "#c0462d"; ctx.lineWidth = 2; line(ctx, tx, ty, ax, ay);
        ctx.fillStyle = "#c0462d"; circle(ctx, tx, ty, 20); ctx.fill();
        ctx.fillStyle = "#fff"; L.setFont(ctx, 700, 22, SANS); ctx.textAlign = "center"; ctx.fillText(String(i + 1), tx, ty + 8); ctx.textAlign = "left";
      });
    } });
  N.add("unit4-biopsych", { layout: "top", bg: ["#3d0f0a", "#0d0302"], ink: "#fde8e0", acc: "#ff8a6b",
    kicker: "Rodrick Sir  ·  Unit 4", title: "Biological Basis of Behaviour", art: function (ctx, R, b, o) {
      // a synapse: two terminals and the vesicles crossing the cleft
      var cy = b.y + b.h / 2;
      ctx.fillStyle = "#c0462d"; ctx.beginPath(); ctx.ellipse(W / 2, cy - 150, 230, 140, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#7a2416"; ctx.beginPath(); ctx.ellipse(W / 2, cy + 230, 300, 120, 0, Math.PI, TAU); ctx.fill();
      for (var i = 0; i < 26; i++) {
        var a = R() * TAU, r = R() * 150; ctx.fillStyle = "#ffd2c2"; circle(ctx, W / 2 + Math.cos(a) * r, cy - 170 + Math.sin(a) * r * 0.5, 9 + R() * 6); ctx.fill();
      }
      for (var k = 0; k < 40; k++) { var x = W / 2 + (R() - 0.5) * 380, y = cy - 20 + R() * 130; L.glowDot(ctx, x, y, 22, "#ffb199", 0.7); ctx.fillStyle = "#fff"; circle(ctx, x, y, 3.5); ctx.fill(); }
      for (var j = 0; j < 7; j++) { ctx.fillStyle = "#ff8a6b"; rr(ctx, W / 2 - 240 + j * 70, cy + 104, 36, 28, 8); ctx.fill(); }
    } });

  // ======================= Cognitive (teal) =======================
  N.add("cognitive", { layout: "panel", bg: ["#0e4a55", "#031a1f"], panel: "#e4f3f1", rule: "#2fb3c4", ink: "#0b3b44", acc: "#1c7684",
    kicker: "Core notes", title: "Cognitive Psychology", sub: "The whole domain, explained cold", art: function (ctx, R, b, o) {
      // a lens bending rays to a point: perception as construction
      var cx = 400, cy = 380;
      for (var i = -6; i <= 6; i++) {
        var y = cy + i * 38; ctx.strokeStyle = hex("#9fe7ef", 0.35 + 0.05 * (6 - Math.abs(i))); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(cx, y); ctx.lineTo(660, cy + i * 2); ctx.lineTo(780, cy - i * 22); ctx.stroke();
      }
      ctx.fillStyle = hex("#2fb3c4", 0.35); ctx.strokeStyle = "#bff4f8"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, 46, 260, 0, 0, TAU); ctx.fill(); ctx.stroke();
      L.glowDot(ctx, 660, cy, 120, "#ffffff", 0.6); ctx.fillStyle = "#fff"; circle(ctx, 660, cy, 8); ctx.fill();
    } });
  N.add("unit5-cognition1", { layout: "top", bg: ["#123c45", "#03141a"], ink: "#e9fbfd", acc: "#5fd3e0",
    kicker: "Rodrick Sir  ·  Unit 5", title: "Attention, Perception & Memory", art: function (ctx, R, b, o) {
      // a field of dots, one spotlight where they come alive
      var sx = 470, sy = b.y + b.h * 0.5, sr = Math.min(190, b.h * 0.42);
      var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; circle(ctx, sx, sy, sr); ctx.fill();
      for (var y = b.y + 20; y < b.y + b.h; y += 34) for (var x = 60; x < 760; x += 34) {
        var d = Math.hypot(x - sx, y - sy), on = d < sr;
        ctx.fillStyle = on ? (R() < 0.2 ? "#ffcf6b" : "#5fd3e0") : "rgba(95,211,224,.22)"; circle(ctx, x, y, on ? 7 : 3.5); ctx.fill();
      }
      ctx.strokeStyle = hex("#ffffff", 0.5); ctx.lineWidth = 2; circle(ctx, sx, sy, sr); ctx.stroke();
    } });
  N.add("unit6-thinking", { layout: "top", bg: ["#0f3f4a", "#041419"], ink: "#eafcff", acc: "#ffcf6b",
    kicker: "Rodrick Sir  ·  Unit 6", title: "Intelligence, Creativity & Thinking", art: function (ctx, R, b, o) {
      // a decision tree branching out, one path lit to the answer
      var lv = 5, x0 = W / 2, y0 = b.y + 20, dy = (b.h - 50) / lv, lit = [];
      var p = 0; for (var l = 0; l < lv; l++) { p = p * 2 + (R() < 0.5 ? 0 : 1); lit.push(p); }
      for (var l2 = 0; l2 < lv; l2++) {
        var n = Math.pow(2, l2 + 1), n0 = Math.pow(2, l2);
        for (var i = 0; i < n; i++) {
          var px = 80 + (Math.floor(i / 2) + 0.5) * (640 / n0), py = y0 + l2 * dy, cx = 80 + (i + 0.5) * (640 / n), cy = y0 + (l2 + 1) * dy;
          var on = lit[l2] === i && (l2 === 0 || lit[l2 - 1] === Math.floor(i / 2));
          ctx.strokeStyle = on ? "#ffcf6b" : "rgba(160,230,240,.3)"; ctx.lineWidth = on ? 5 : 2; line(ctx, l2 === 0 ? x0 : px, py, cx, cy);
          ctx.fillStyle = on ? "#ffcf6b" : "rgba(160,230,240,.55)"; circle(ctx, cx, cy, on ? 10 : 5); ctx.fill();
        }
      }
      L.glowDot(ctx, x0, y0, 60, "#ffcf6b", 0.6); ctx.fillStyle = "#ffcf6b"; circle(ctx, x0, y0, 12); ctx.fill();
    } });

  // ======================= Clinical (purple) =======================
  N.add("abnormal", { layout: "top", bg: ["#f4eef6", "#e3d8e8"], ink: "#2b1433", acc: "#6a3a7c",
    kicker: "Core notes", title: "Abnormal Psychology & Classification", art: function (ctx, R, b, o) {
      // the normal curve, its two tails shaded: where "abnormal" starts
      var x0 = 70, x1 = 730, base = b.y + b.h - 40, hgt = b.h - 90, cx = (x0 + x1) / 2, sd = (x1 - x0) / 7.2;
      grid(ctx, { x: 40, y: b.y, w: 720, h: b.h - 20 }, 36, "rgba(106,58,124,.12)", 1);
      function y(x) { return base - bell((x - cx) / sd) * hgt; }
      [[x0, cx - 2 * sd], [cx + 2 * sd, x1]].forEach(function (t) {
        ctx.fillStyle = "#b04a9a"; ctx.beginPath(); ctx.moveTo(t[0], base);
        for (var x = t[0]; x <= t[1]; x += 2) ctx.lineTo(x, y(x)); ctx.lineTo(t[1], base); ctx.fill();
      });
      ctx.fillStyle = "rgba(106,58,124,.14)"; ctx.beginPath(); ctx.moveTo(cx - 2 * sd, base); for (var x2 = cx - 2 * sd; x2 <= cx + 2 * sd; x2 += 2) ctx.lineTo(x2, y(x2)); ctx.lineTo(cx + 2 * sd, base); ctx.fill();
      ctx.strokeStyle = "#2b1433"; ctx.lineWidth = 5; ctx.beginPath(); for (var x3 = x0; x3 <= x1; x3 += 2) x3 === x0 ? ctx.moveTo(x3, y(x3)) : ctx.lineTo(x3, y(x3)); ctx.stroke();
      ctx.lineWidth = 3; line(ctx, x0 - 10, base, x1 + 10, base);
      [-2, 2].forEach(function (k) { ctx.setLineDash([8, 8]); ctx.strokeStyle = "#6a3a7c"; line(ctx, cx + k * sd, base, cx + k * sd, b.y + 30); ctx.setLineDash([]); });
    } });
  N.add("clinical-positive-foundations", { layout: "panel", bg: ["#ffb35c", "#c2410c"], cx: 400, cy: 640, panel: "#3b1f4a", rule: "#ffd27a", ink: "#fff4e6", acc: "#ffd27a",
    kicker: "MA coursework", title: "Foundations of Clinical Psychology", sub: "and Positive Psychology", art: function (ctx, R, b, o) {
      // a sun rising over the horizon, rays fanning out
      var cx = 400, cy = 700;
      for (var i = 0; i < 26; i++) { var a = Math.PI + (i + 0.5) * Math.PI / 26; ctx.strokeStyle = hex("#fff4d6", i % 2 ? 0.25 : 0.5); ctx.lineWidth = i % 2 ? 6 : 12; line(ctx, cx + Math.cos(a) * 250, cy + Math.sin(a) * 250, cx + Math.cos(a) * 900, cy + Math.sin(a) * 900); }
      L.glowDot(ctx, cx, cy, 380, "#fff1c1", 0.8); ctx.fillStyle = "#fff6da"; circle(ctx, cx, cy, 200); ctx.fill();
      for (var k = 0; k < 4; k++) { ctx.fillStyle = hex("#3b1f4a", 0.35 + k * 0.2); ctx.fillRect(0, 690 + k * 24, W, 24); }
    } });
  N.add("therapy", { layout: "panel", bg: ["#2c1640", "#0c0514"], panel: "#efe6f5", rule: "#c08bd8", ink: "#2c1640", acc: "#8e4fae",
    kicker: "Core notes", title: "Therapy, Counselling & Ethics", art: function (ctx, R, b, o) {
      // two faces in profile, in conversation, the space between them full of soft waves
      var l = L.head(-60, 190, 380, false), r = L.head(480, 190, 380, true);
      ctx.fillStyle = "#c08bd8"; L.poly(ctx, l, true); ctx.fill();
      ctx.fillStyle = "#f1c27d"; L.poly(ctx, r, true); ctx.fill();
      // what passes between them: arcs from each side meeting in the middle
      for (var i = 1; i <= 5; i++) {
        ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.strokeStyle = hex("#c08bd8", 1 - i * 0.14); ctx.beginPath(); ctx.arc(300, 440, 26 + i * 22, -0.55, 0.55); ctx.stroke();
        ctx.strokeStyle = hex("#f1c27d", 1 - i * 0.14); ctx.beginPath(); ctx.arc(500, 440, 26 + i * 22, Math.PI - 0.55, Math.PI + 0.55); ctx.stroke();
      }
    } });

  // ======================= Social and Personality (green) =======================
  N.add("social", { layout: "panel", bg: ["#1f5a2c", "#07190b"], panel: "#eaf4e4", rule: "#9be07a", ink: "#163d1e", acc: "#3e7c45",
    kicker: "Core notes", title: "Social & General Psychology", art: function (ctx, R, b, o) {
      // in-group and out-group: clusters of people-dots, ringed
      var groups = [[260, 300, 150, "#9be07a"], [560, 470, 130, "#ffd166"], [230, 620, 90, "#eaf4e4"]];
      groups.forEach(function (gp) {
        ctx.strokeStyle = hex(gp[3], 0.45); ctx.lineWidth = 3; ctx.setLineDash([10, 10]); circle(ctx, gp[0], gp[1], gp[2] + 26); ctx.stroke(); ctx.setLineDash([]);
        for (var i = 0; i < gp[2] / 6; i++) {
          var a = R() * TAU, r = Math.sqrt(R()) * gp[2];
          var x = gp[0] + Math.cos(a) * r, y = gp[1] + Math.sin(a) * r;
          ctx.fillStyle = gp[3]; circle(ctx, x, y - 9, 8); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y + 10, 11, 9, 0, Math.PI, TAU); ctx.fill();
        }
      });
    } });
  N.add("personality", { layout: "top", bg: ["#173e22", "#04120a"], ink: "#eefbe9", acc: "#ffd166",
    kicker: "Core notes", title: "Personality", sub: "The full book, chapter by chapter", art: function (ctx, R, b, o) {
      // a head in profile cut into strata: the layers of a personality
      var s = Math.min(b.h * 0.8, 520), pts = L.head(W / 2 - s * 0.48, b.y + 10, s, false);
      ctx.save(); L.poly(ctx, pts, true); ctx.clip();
      var cols = ["#ffd166", "#9be07a", "#4fb286", "#2d8a6e", "#f4a259", "#e76f51", "#8ecae6"], y = b.y + 10;
      for (var i = 0; y < b.y + b.h + 40; i++) { var h = 38 + R() * 60; ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.moveTo(0, y);
        for (var x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.012 + i) * 14); ctx.lineTo(W, y + h + 20); ctx.lineTo(0, y + h + 20); ctx.fill(); y += h; }
      ctx.restore();
    } });
  N.add("developmental", { layout: "panel", bg: ["#2c6b39", "#0a2410"], panel: "#fff6dd", rule: "#f4a259", ink: "#24502c", acc: "#c76b1c",
    kicker: "Core notes", title: "Developmental Psychology", sub: "From the first year to old age", art: function (ctx, R, b, o) {
      // a growth spiral: dots growing as the line turns outward
      var cx = 440, cy = 360, a = 0, r = 6, END = 9.3;
      ctx.strokeStyle = hex("#fff6dd", 0.5); ctx.lineWidth = 4; ctx.beginPath();
      for (a = 0; a < END; a += 0.03) { r = 8 * Math.exp(0.38 * a); var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      for (a = 1.6; a < END; a += 0.62) { r = 8 * Math.exp(0.38 * a); var x2 = cx + Math.cos(a) * r, y2 = cy + Math.sin(a) * r, s = 2 + a * 3.4;
        L.glowDot(ctx, x2, y2, s * 2.6, "#ffe08a", 0.35); ctx.fillStyle = mix("#fff1b8", "#f4a259", a / END); circle(ctx, x2, y2, s); ctx.fill(); }
    } });
  N.add("unit7-personality", { layout: "top", bg: ["#13361d", "#030c06"], ink: "#effbe9", acc: "#ffd166",
    kicker: "Rodrick Sir  ·  Unit 7", title: "Personality, Emotion & Motivation", art: function (ctx, R, b, o) {
      // a wheel of eight emotions
      var cx = W / 2, cy = b.y + b.h / 2, r = Math.min(b.h / 2 - 10, 260), cols = ["#ffd166", "#9be07a", "#3aa76d", "#4ea8de", "#5e60ce", "#b5179e", "#e63946", "#f4a259"];
      for (var i = 0; i < 8; i++) {
        var a0 = i * TAU / 8 - Math.PI / 2 - TAU / 16, a1 = a0 + TAU / 8;
        for (var k = 3; k >= 1; k--) { ctx.fillStyle = hex(cols[i], 0.35 + 0.22 * (3 - k)); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r * k / 3, a0 + 0.02, a1 - 0.02); ctx.closePath(); ctx.fill(); }
      }
      ctx.fillStyle = "#13361d"; circle(ctx, cx, cy, r * 0.16); ctx.fill();
    } });
  N.add("unit8-social", { layout: "top", bg: ["#f2f6ee", "#dfe8d6"], ink: "#18361f", acc: "#3e7c45",
    kicker: "Rodrick Sir  ·  Unit 8", title: "Social Psychology", sub: "Conformity, attitudes, groups and helping", art: function (ctx, R, b, o) {
      // Asch's lines: the standard on the left, three to compare, a row of faces agreeing on the wrong one
      var base = b.y + b.h * 0.62, unit = Math.min(1.1, b.h / 520);
      ctx.fillStyle = "#18361f"; ctx.fillRect(150, base - 250 * unit, 18, 250 * unit);
      [[430, 300, "A"], [520, 250, "B"], [610, 180, "C"]].forEach(function (c) {
        ctx.fillStyle = c[2] === "A" ? "#e76f51" : "#18361f"; ctx.fillRect(c[0], base - c[1] * unit, 18, c[1] * unit);
        L.setFont(ctx, 700, 30, SANS); ctx.fillStyle = "#18361f"; ctx.textAlign = "center"; ctx.fillText(c[2], c[0] + 9, base + 44); ctx.textAlign = "left";
      });
      ctx.strokeStyle = "rgba(24,54,31,.3)"; ctx.lineWidth = 3; line(ctx, 300, base - 260 * unit, 300, base + 10);
      for (var i = 0; i < 7; i++) { var x = 130 + i * 86, y = b.y + b.h - 40; ctx.fillStyle = i === 5 ? "#3e7c45" : "#e76f51"; circle(ctx, x, y - 22, 16); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y + 6, 24, 18, 0, Math.PI, TAU); ctx.fill(); }
    } });
  N.add("unit9-development", { layout: "top", bg: ["#1d4a28", "#06150a"], ink: "#effbe9", acc: "#ffd166",
    kicker: "Rodrick Sir  ·  Unit 9", title: "Human Development & Intervention", art: function (ctx, R, b, o) {
      // steps climbing, a figure at each stage growing taller
      var n = 6, sw = 640 / n, base = b.y + b.h - 20, sh = (b.h - 120) / n;
      for (var i = 0; i < n; i++) {
        var x = 80 + i * sw, y = base - (i + 1) * sh;
        ctx.fillStyle = mix("#3e7c45", "#9be07a", i / n); ctx.fillRect(x, y, sw + 1, base - y);
        var fh = 26 + i * 9; ctx.fillStyle = "#ffd166"; circle(ctx, x + sw / 2, y - fh - 12, 9 + i * 1.6); ctx.fill();
        rr(ctx, x + sw / 2 - (6 + i), y - fh, 12 + 2 * i, fh, 6 + i); ctx.fill();
      }
    } });
  N.add("unit10-emerging", { layout: "panel", bg: ["#0d3a2a", "#02110b"], panel: "#e9f8ee", rule: "#5ee39b", ink: "#0f3b29", acc: "#1f8a5b",
    kicker: "Rodrick Sir  ·  Unit 10", title: "Emerging Areas", sub: "Positive, health, cyber, environmental and more", art: function (ctx, R, b, o) {
      // new shoots coming up out of the ground
      for (var k = 0; k < 4; k++) { ctx.fillStyle = hex("#3b2a1a", 0.5 + k * 0.15); ctx.fillRect(0, 640 + k * 36, W, 36); }
      [[200, 0.8], [400, 1.15], [600, 0.95]].forEach(function (s, i) {
        var h = 330 * s[1], x = s[0], top = 640 - h;
        ctx.strokeStyle = "#5ee39b"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, 650); ctx.quadraticCurveTo(x - 30, 640 - h / 2, x, top); ctx.stroke();
        [[-1, 0.35], [1, 0.55], [-1, 0.75], [1, 0.95]].forEach(function (lf) {
          var ly = 650 - h * lf[1], lx = x - 12 * (1 - lf[1]); ctx.fillStyle = lf[1] > 0.9 ? "#b8f5cf" : "#5ee39b";
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(lf[0] * -0.7); ctx.beginPath(); ctx.ellipse(lf[0] * 46, 0, 50, 20, 0, 0, TAU); ctx.fill(); ctx.restore();
        });
      });
      L.glowDot(ctx, 640, 150, 160, "#ffe8a3", 0.6);
    } });

  // ======================= Stats and Tests (blue) =======================
  N.add("research", { layout: "top", bg: ["#f1f4fa", "#dde4f0"], ink: "#14274a", acc: "#244f8c",
    kicker: "Core notes", title: "Research Methods & Statistics", art: function (ctx, R, b, o) {
      // a scatter on graph paper and its regression line
      var bx = { x: 70, y: b.y + 10, w: 660, h: b.h - 30 };
      grid(ctx, bx, 33, "rgba(36,79,140,.14)", 1);
      ctx.strokeStyle = "#14274a"; ctx.lineWidth = 3; line(ctx, bx.x, bx.y + bx.h, bx.x + bx.w, bx.y + bx.h); line(ctx, bx.x, bx.y, bx.x, bx.y + bx.h);
      for (var i = 0; i < 60; i++) { var t = R(), x = bx.x + 30 + t * (bx.w - 60), y = bx.y + bx.h - 30 - t * (bx.h - 80) + (R() - 0.5) * bx.h * 0.36;
        ctx.fillStyle = R() < 0.15 ? "#e76f51" : "#244f8c"; circle(ctx, x, Math.min(bx.y + bx.h - 10, Math.max(bx.y + 10, y)), 8); ctx.fill(); }
      ctx.strokeStyle = "#e76f51"; ctx.lineWidth = 5; line(ctx, bx.x + 20, bx.y + bx.h - 20, bx.x + bx.w - 10, bx.y + 40);
    } });
  N.add("research-stats", { layout: "top", bg: ["#173a6e", "#050f22"], ink: "#eef3ff", acc: "#ffb86b",
    kicker: "Rodrick Sir  ·  Research", title: "Research Methods & Statistics", art: function (ctx, R, b, o) {
      // two distributions overlapping: the t-test picture
      var base = b.y + b.h - 30, hgt = b.h - 70, sd = 80;
      [[310, "#8fb3ff"], [490, "#ffb86b"]].forEach(function (d) {
        ctx.fillStyle = hex(d[1], 0.35); ctx.strokeStyle = d[1]; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(60, base);
        for (var x = 60; x <= 740; x += 3) ctx.lineTo(x, base - bell((x - d[0]) / sd) * hgt); ctx.lineTo(740, base); ctx.fill(); ctx.stroke();
        ctx.setLineDash([8, 8]); ctx.lineWidth = 2; line(ctx, d[0], base, d[0], base - hgt - 10); ctx.setLineDash([]);
      });
      ctx.strokeStyle = "#eef3ff"; ctx.lineWidth = 3; line(ctx, 50, base, 750, base);
    } });
  N.add("unit3-psychometrics", { layout: "top", bg: ["#1b3f78", "#061227"], ink: "#eef3ff", acc: "#7fd1ff",
    kicker: "Rodrick Sir  ·  Unit 3", title: "Psychometrics & Test Construction", art: function (ctx, R, b, o) {
      // reliability and validity: two targets, one tight off-centre cluster, one tight on the bullseye
      var r = Math.min(150, b.h / 2 - 20), cy = b.y + b.h / 2;
      [[220, -0.55], [580, 0]].forEach(function (t, k) {
        for (var i = 5; i >= 1; i--) { ctx.fillStyle = i % 2 ? "#eef3ff" : "#2c5aa0"; circle(ctx, t[0], cy, r * i / 5); ctx.fill(); }
        var ox = t[0] + t[1] * r * 0.9, oy = cy - (k ? 0 : r * 0.45);
        for (var j = 0; j < 7; j++) { ctx.fillStyle = "#ff6b6b"; circle(ctx, ox + (R() - 0.5) * 30, oy + (R() - 0.5) * 30, 8); ctx.fill(); }
        L.setFont(ctx, 600, 24, SANS); ctx.fillStyle = "#7fd1ff"; ctx.textAlign = "center"; ctx.fillText(k ? "Reliable, valid" : "Reliable", t[0], cy + r + 44); ctx.textAlign = "left";
      });
    } });
  N.add("assessment", { layout: "top", bg: ["#16335f", "#050e1e"], ink: "#eef3ff", acc: "#ff7b7b",
    kicker: "Core notes", title: "Psychological Assessment & Testing", art: function (ctx, R, b, o) {
      // block design: nine red and white cubes, the pattern half done
      var s = Math.min(150, (b.h - 30) / 3), x0 = W / 2 - 1.5 * s, y0 = b.y + (b.h - 3 * s) / 2;
      for (var i = 0; i < 9; i++) {
        var x = x0 + (i % 3) * s, y = y0 + Math.floor(i / 3) * s, k = Math.floor(R() * 4), gap = 6;
        ctx.fillStyle = "#f6f2ea"; ctx.fillRect(x + gap, y + gap, s - 2 * gap, s - 2 * gap);
        ctx.fillStyle = "#d63b3b"; ctx.beginPath();
        var c = [[x + gap, y + gap], [x + s - gap, y + gap], [x + s - gap, y + s - gap], [x + gap, y + s - gap]];
        if (i === 4 || i === 8) ctx.rect(x + gap, y + gap, s - 2 * gap, s - 2 * gap);
        else { ctx.moveTo(c[k][0], c[k][1]); ctx.lineTo(c[(k + 1) % 4][0], c[(k + 1) % 4][1]); ctx.lineTo(c[(k + 2) % 4][0], c[(k + 2) % 4][1]); ctx.closePath(); }
        ctx.fill();
      }
    } });
  N.add("psych-tests", { layout: "panel", bg: ["#1f4a8a", "#07152d"], panel: "#eef2fa", rule: "#ffb86b", ink: "#14274a", acc: "#244f8c",
    kicker: "Test bank", title: "Psychological Tests", sub: "Authors, versions, items and subtests", art: function (ctx, R, b, o) {
      // an answer sheet: rows of bubbles, some filled
      ctx.save(); ctx.translate(400, 400); ctx.rotate(-0.08);
      ctx.fillStyle = "#f7f9fd"; ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 30; ctx.fillRect(-270, -330, 540, 680); ctx.shadowBlur = 0;
      for (var r = 0; r < 12; r++) {
        var y = -280 + r * 54, pick = Math.floor(R() * 4);
        ctx.fillStyle = "#8a98b5"; L.setFont(ctx, 600, 22, SANS); ctx.fillText(String(r + 1), -240, y + 8);
        for (var c = 0; c < 4; c++) { var x = -150 + c * 100; ctx.strokeStyle = "#244f8c"; ctx.lineWidth = 3; circle(ctx, x, y, 17); ctx.stroke();
          if (c === pick) { ctx.fillStyle = r === 7 ? "#e76f51" : "#14274a"; circle(ctx, x, y, 13); ctx.fill(); } }
      }
      ctx.restore();
    } });

  // ======================= Reference and Theory (orange) =======================
  N.add("concepts", { layout: "top", bg: ["#1d1a3a", "#07061a"], ink: "#fff3e6", acc: "#ffb35c",
    kicker: "Quick reference", title: "Effects, Theories & Originators", art: function (ctx, R, b, o) {
      // constellations: every effect a star, its originator the bright one
      for (var i = 0; i < 160; i++) { ctx.fillStyle = hex("#ffffff", 0.2 + R() * 0.5); circle(ctx, R() * W, b.y + R() * b.h, R() * 2.2); ctx.fill(); }
      for (var c = 0; c < 4; c++) {
        var cx = 150 + (c % 2) * 330 + R() * 120, cy = b.y + 60 + Math.floor(c / 2) * (b.h / 2) + R() * (b.h / 2 - 140), pts = [];
        for (var k = 0; k < 5; k++) pts.push([cx + (R() - 0.5) * 230, cy + (R() - 0.5) * 150]);
        ctx.strokeStyle = hex("#ffb35c", 0.55); ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(function (p, j) { j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke();
        pts.forEach(function (p, j) { L.glowDot(ctx, p[0], p[1], j ? 18 : 40, "#ffd59e", 0.8); ctx.fillStyle = j ? "#ffe7c4" : "#fff"; circle(ctx, p[0], p[1], j ? 4 : 7); ctx.fill(); });
      }
    } });
  N.add("lookalikes", { layout: "panel", bg: ["#a34a0c", "#2e1203"], panel: "#fff1e0", rule: "#ffb35c", ink: "#4a2206", acc: "#cf721c",
    kicker: "Quick reference", title: "Lookalikes", sub: "Telling two close terms apart on the options", art: function (ctx, R, b, o) {
      // two near-identical grids of dots: spot the one that differs
      var odd = Math.floor(R() * 25);
      [[210, 380], [590, 380]].forEach(function (g, k) {
        ctx.fillStyle = "rgba(255,241,224,.08)"; rr(ctx, g[0] - 165, g[1] - 165, 330, 330, 30); ctx.fill();
        for (var i = 0; i < 25; i++) { var x = g[0] - 120 + (i % 5) * 60, y = g[1] - 120 + Math.floor(i / 5) * 60, diff = k === 1 && i === odd;
          ctx.fillStyle = diff ? "#ffe066" : "#ffb35c"; if (diff) { L.glowDot(ctx, x, y, 50, "#ffe066", 0.6); rr(ctx, x - 17, y - 17, 34, 34, 6); } else circle(ctx, x, y, 17); ctx.fill(); }
      });
      ctx.fillStyle = "#fff1e0"; L.setFont(ctx, 700, 60, SANS); ctx.textAlign = "center"; ctx.fillText("≠", 400, 400); ctx.textAlign = "left";
    } });
  N.add("textbook", { layout: "top", bg: ["#3a2412", "#0f0904"], ink: "#fff3e6", acc: "#ffb35c",
    kicker: "Quick reference", title: "The Complete Textbook", sub: "Everything in one page", art: function (ctx, R, b, o) {
      // an open book, every line of both pages filled: everything in one place
      var cx = W / 2, cy = b.y + b.h / 2 + 10, pw = 300, ph = Math.min(400, b.h - 70);
      L.glowDot(ctx, cx, cy, 380, "#ffb35c", 0.25);
      [-1, 1].forEach(function (sd) {
        ctx.fillStyle = "#c98a3d"; ctx.beginPath(); ctx.moveTo(cx, cy - ph / 2 + 18); ctx.quadraticCurveTo(cx + sd * pw * 0.5, cy - ph / 2 - 6, cx + sd * (pw + 10), cy - ph / 2 + 4);
        ctx.lineTo(cx + sd * (pw + 10), cy + ph / 2 + 12); ctx.quadraticCurveTo(cx + sd * pw * 0.5, cy + ph / 2 + 2, cx, cy + ph / 2 + 22); ctx.fill();
        ctx.fillStyle = "#fbf1e1"; ctx.beginPath(); ctx.moveTo(cx, cy - ph / 2 + 10); ctx.quadraticCurveTo(cx + sd * pw * 0.5, cy - ph / 2 - 14, cx + sd * pw, cy - ph / 2);
        ctx.lineTo(cx + sd * pw, cy + ph / 2); ctx.quadraticCurveTo(cx + sd * pw * 0.5, cy + ph / 2 - 10, cx, cy + ph / 2 + 12); ctx.fill();
        for (var l = 0; l < 13; l++) { var y = cy - ph / 2 + 36 + l * ((ph - 70) / 12), x0 = cx + sd * 30, x1 = cx + sd * (pw - 30) * (l % 5 === 4 ? 0.6 : 1);
          ctx.strokeStyle = l === 0 ? "#cf721c" : "rgba(58,36,18,.42)"; ctx.lineWidth = l === 0 ? 9 : 5; line(ctx, x0, y, x1, y); }
      });
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(cx - 2, cy - ph / 2 + 6, 4, ph + 10);
    } });
  N.add("systems-theories", { layout: "top", bg: ["#f7efe5", "#ead9c4"], ink: "#3a1f08", acc: "#cf721c",
    kicker: "Systems and theories", title: "Systems & Theories of Psychology", art: function (ctx, R, b, o) {
      // the schools as a family tree from one root
      var root = [W / 2, b.y + b.h - 30], kids = ["Structuralism", "Functionalism", "Behaviourism", "Gestalt", "Psychoanalysis", "Humanism", "Cognitive"];
      kids.forEach(function (k, i) {
        var x = 90 + i * (620 / (kids.length - 1)), y = b.y + 40 + (i % 2) * 70;
        ctx.strokeStyle = hex("#3a1f08", 0.6); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(root[0], root[1]); ctx.bezierCurveTo(root[0], root[1] - 160, x, y + 200, x, y); ctx.stroke();
        ctx.fillStyle = i === 2 ? "#cf721c" : "#3a1f08"; circle(ctx, x, y, 14); ctx.fill();
      });
      ctx.fillStyle = "#cf721c"; circle(ctx, root[0], root[1], 22); ctx.fill();
    } });
  N.add("systems-theories-explained", { layout: "top", bg: ["#3a1f08", "#120802"], ink: "#fff3e6", acc: "#ffb35c",
    kicker: "Systems and theories", title: "Answer Explanations", sub: "Why each answer is right, school by school", art: function (ctx, R, b, o) {
      // the same tree, each school ticked
      var root = [W / 2, b.y + b.h - 30];
      for (var i = 0; i < 7; i++) {
        var x = 90 + i * (620 / 6), y = b.y + 40 + (i % 2) * 70;
        ctx.strokeStyle = hex("#ffb35c", 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(root[0], root[1]); ctx.bezierCurveTo(root[0], root[1] - 160, x, y + 200, x, y); ctx.stroke();
        ctx.fillStyle = "#ffb35c"; circle(ctx, x, y, 22); ctx.fill();
        ctx.strokeStyle = "#3a1f08"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x - 2, y + 8); ctx.lineTo(x + 11, y - 8); ctx.stroke();
      }
      ctx.fillStyle = "#fff3e6"; circle(ctx, root[0], root[1], 22); ctx.fill();
    } });
  N.add("requested-topics", { layout: "panel", bg: ["#b9561a", "#3a1404"], panel: "#2a1305", rule: "#ffb35c", ink: "#fff1e0", acc: "#ffb35c",
    kicker: "You asked", title: "Requested Topics", sub: "Diathesis-stress, Bleuler's four A's, planned behaviour, brain scans", art: function (ctx, R, b, o) {
      // a question mark made of points of light
      ctx.save(); ctx.translate(400, 390);
      var path = []; for (var a = -Math.PI * 1.05; a <= Math.PI * 0.45; a += 0.08) path.push([Math.cos(a) * 150, -110 + Math.sin(a) * 150]);
      for (var t = 0; t <= 1; t += 0.1) path.push([150 * Math.cos(Math.PI * 0.45) * (1 - t), -110 + 150 * Math.sin(Math.PI * 0.45) + t * 120]);
      path.forEach(function (p) { L.glowDot(ctx, p[0], p[1], 30, "#ffe0b0", 0.55); ctx.fillStyle = "#fff4e2"; circle(ctx, p[0], p[1], 9); ctx.fill(); });
      L.glowDot(ctx, 0, 250, 60, "#ffe0b0", 0.8); ctx.fillStyle = "#fff"; circle(ctx, 0, 250, 20); ctx.fill();
      ctx.restore();
    } });
  N.add("blatt-spitz-depression", { layout: "top", bg: ["#2b1a3a", "#0b0612"], ink: "#fff3e6", acc: "#ffb35c",
    kicker: "Blatt & Spitz", title: "Anaclitic vs Introjective Depression", art: function (ctx, R, b, o) {
      // left: one leaning on another (anaclitic); right: one alone, a hard ring inside (introjective)
      var cy = b.y + b.h / 2, r = Math.min(110, b.h / 3);
      ctx.fillStyle = "#ffb35c"; circle(ctx, 180, cy + 20, r); ctx.fill();
      ctx.fillStyle = hex("#ffb35c", 0.35); circle(ctx, 300, cy - 10, r * 0.9); ctx.fill();
      ctx.strokeStyle = hex("#fff3e6", 0.4); ctx.lineWidth = 2; ctx.setLineDash([6, 8]); line(ctx, 400, b.y + 10, 400, b.y + b.h - 10); ctx.setLineDash([]);
      ctx.fillStyle = "#8ecae6"; circle(ctx, 600, cy, r); ctx.fill();
      ctx.strokeStyle = "#1d3557"; ctx.lineWidth = 10; circle(ctx, 600, cy, r * 0.55); ctx.stroke();
    } });
  N.add("exam-papers", { layout: "top", bg: ["#3d2510", "#100903"], ink: "#fff3e6", acc: "#ffb35c",
    kicker: "Rodrick Sir  ·  UGC NET", title: "Past Papers & Syllabus", sub: "UGC NET Psychology", art: function (ctx, R, b, o) {
      // a fanned stack of question papers
      for (var i = 0; i < 4; i++) {
        ctx.save(); ctx.translate(400 + (i - 1.5) * 40, b.y + b.h / 2 + 20); ctx.rotate((i - 1.5) * 0.1);
        var w = 380, h = Math.min(500, b.h * 0.92);
        ctx.fillStyle = mix("#e9dcc6", "#fffaf1", i / 3); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 24; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowBlur = 0;
        if (i === 3) {
          ctx.fillStyle = "#3d2510"; L.setFont(ctx, 700, 24, SANS); ctx.fillText("Paper II  ·  Psychology", -w / 2 + 30, -h / 2 + 50);
          for (var q = 0; q < 6; q++) { var y = -h / 2 + 100 + q * ((h - 130) / 6); ctx.fillStyle = "rgba(61,37,16,.35)"; ctx.fillRect(-w / 2 + 30, y, w - 60, 8); ctx.fillRect(-w / 2 + 30, y + 18, w * 0.5, 8);
            for (var c = 0; c < 4; c++) { ctx.strokeStyle = "#cf721c"; ctx.lineWidth = 2; circle(ctx, -w / 2 + 44 + c * 60, y + 46, 9); ctx.stroke(); } }
        }
        ctx.restore();
      }
    } });

  // ======================= shared with Textbooks: same book, same cover =======================
  N.add("pinel", { alias: "pinel-biopsychology" });
  N.add("eysenck", { alias: "cognitive-eysenck-keane" });
  N.add("dsm5tr", { alias: "dsm5tr-exam-cut" });
  N.add("abnormal-barlow-durand", { alias: "barlow-durand-abnormal" });
  N.add("statistics", { alias: "statistics-research" });

  // export the helpers for archive.js
  N.h = { circle: circle, line: line, rr: rr, grid: grid, neuron: neuron, inkblot: inkblot, bell: bell, TAU: TAU };
})();
