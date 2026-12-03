/* A brain made of points of light, drawn on a 2D canvas.
   Brain.create(canvas) -> { view(yaw, pitch), focus(regionId or null, amount 0..1), start(), stop(), draw() }
   Axes: x left(-) to right(+), y down(-) to up(+), z back(-) to front(+). Yaw 0 = the left lateral view
   (front of the brain on the left of the screen), the way Pinel draws it.
   Regions: "amyg" amygdala, "pfc" prefrontal cortex, "wern" Wernicke's area (left), "hipp" hippocampus. */
(function () {
  "use strict";
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var R = rng(20261207);
  function dir() { var u = R() * 2 - 1, a = R() * 2 * Math.PI, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; }

  var REGIONS = {
    amyg: { name: "Amygdala", col: [255, 96, 84] },
    pfc: { name: "Prefrontal cortex", col: [255, 179, 64] },
    wern: { name: "Wernicke's area", col: [90, 200, 250] },
    hipp: { name: "Hippocampus", col: [185, 140, 255] }
  };

  // ---- build the cloud once: x, y, z, brightness, region, normal x, y, z (stride 8) ----
  var pts = [], IDX = { amyg: 1, pfc: 2, wern: 3, hipp: 4 }, S = 8;
  function add(x, y, z, a, g, nx, ny, nz) {
    var l = Math.hypot(nx || 0, ny || 0, nz || 0) || 1;
    pts.push(x, y, z, a, g || 0, (nx || 0) / l, (ny || 0) / l, (nz || 0) / l);
  }
  function fissure(z) { return -0.085 + (0.22 - z) * 0.3; } // lateral (Sylvian) fissure, front-low to back-high
  function centralGap(y, z) {                                // central sulcus: top, just behind the middle, down and forward
    var t = (0.31 - y) / 0.36, zc = -0.04 + 0.13 * t;
    return t > -0.05 && t < 1.02 && Math.abs(z - zc) < 0.012;
  }
  // folds: a warped wave, so the ridges wander like gyri instead of running in stripes
  function gyri(x, y, z) {
    var wx = 9 * Math.sin(7 * y + 4 * z + 1.3) + 5 * Math.sin(11 * x + 6 * z);
    var wy = 8 * Math.sin(6 * z + 5 * x + 2.1) + 4 * Math.sin(13 * y);
    return Math.sin(34 * z + wx) * 0.6 + Math.sin(31 * y + wy) * 0.6;
  }
  function cortex(px, py, pz, nx, ny, nz, reg) {
    var g = gyri(px, py, pz);
    if (g < -0.1) { if (R() < 0.72) return; add(px, py, pz, 0.12, reg, nx, ny, nz); return; } // sulcus: sparse and dim
    add(px, py, pz, 0.62 + 0.38 * Math.min(1, g), reg, nx, ny, nz);
  }
  [-1, 1].forEach(function (h) {
    var cx = h * 0.185;
    for (var i = 0; i < 11000; i++) {
      var d = dir(), x = d[0], y = d[1], z = d[2];
      var px = cx + 0.2 * x, py = 0.03 + 0.3 * y, pz = 0.47 * z;
      var nx = x / 0.2, ny = y / 0.3, nz = z / 0.47;
      if (x * h < 0) { px = cx + 0.2 * x * 0.32; nx = -h * 3; }   // flat medial wall
      if (y < 0) { py = 0.03 + 0.3 * y * 0.5; ny *= 2; }          // flatter base
      py -= 0.07 * Math.max(0, z) * Math.max(0, z);
      if (z < -0.6) px = cx + (px - cx) * (1 + (z + 0.6) * 0.6);
      var lateral = Math.abs(px) > 0.27;
      if (lateral && pz > -0.24 && pz < 0.25 && Math.abs(py - fissure(pz)) < 0.017) continue;
      if (lateral && centralGap(py, pz)) continue;
      if (py < fissure(pz) - 0.02 && lateral && pz > -0.2 && pz < 0.27 && y < 0) continue; // the temporal lobe covers this
      var reg = 0;
      if (pz > 0.27 && py > -0.07) reg = IDX.pfc;
      if (h < 0 && lateral) { var dx = px + 0.37, dy = py + 0.02, dz = pz + 0.15; if (dx * dx + dy * dy * 1.6 + dz * dz < 0.011) reg = IDX.wern; }
      cortex(px, py, pz, nx, ny, nz, reg);
    }
    for (var j = 0; j < 3600; j++) {                            // temporal lobe, below the fissure
      var e = dir(), tx = h * 0.2 + 0.15 * e[0], ty = -0.115 + 0.105 * e[1], tz = 0.02 + 0.25 * e[2];
      if (e[0] * h < -0.2) continue;
      if (ty > fissure(tz) - 0.017) continue;
      var r2 = 0;
      if (h < 0) { var ex = tx + 0.35, ey = ty + 0.035, ez = tz + 0.15; if (ex * ex + ey * ey * 1.6 + ez * ez < 0.011) r2 = IDX.wern; }
      cortex(tx, ty, tz, e[0] / 0.15, e[1] / 0.105, e[2] / 0.25, r2);
    }
    for (var k = 0; k < 170; k++) { var f = dir(), rr = Math.cbrt(R()); add(h * 0.165 + 0.034 * f[0] * rr, -0.15 + 0.03 * f[1] * rr, 0.12 + 0.042 * f[2] * rr, 0.5, IDX.amyg); }
    for (var m = 0; m < 420; m++) {
      var t = R(), q = dir(), rad = 0.026 * (1 - 0.45 * t) * Math.sqrt(R());
      add(h * (0.17 - 0.035 * t) + rad * q[0], -0.16 + 0.15 * Math.pow(t, 1.6) + rad * q[1], 0.075 - 0.29 * t + rad * q[2], 0.5, IDX.hipp);
    }
  });
  for (var c = 0; c < 2600; c++) {                              // cerebellum, under the back, fine folia
    var b = dir(), bx = 0.22 * b[0], by = -0.2 + 0.1 * b[1], bz = -0.31 + 0.13 * b[2];
    if (by > -0.13 && bz > -0.34) continue;
    var fol = Math.sin(95 * by + 6 * Math.sin(8 * bx));
    if (fol < -0.3 && R() < 0.75) continue;
    add(bx, by, bz, fol > -0.3 ? 0.45 + 0.25 * fol : 0.1, 0, b[0] / 0.22, b[1] / 0.1, b[2] / 0.13);
  }
  for (var s = 0; s < 600; s++) {                               // brainstem
    var tt = R(), an = R() * 2 * Math.PI, rs = 0.046 - 0.01 * tt;
    add(rs * Math.cos(an), -0.1 - 0.3 * tt, -0.1 - 0.08 * tt + rs * Math.sin(an), 0.38, 0, Math.cos(an), 0, Math.sin(an));
  }

  var N = pts.length / S, P = new Float32Array(pts);
  var cent = {};
  Object.keys(IDX).forEach(function (id) {
    var sx = 0, sy = 0, sz = 0, n = 0;
    for (var i = 0; i < N; i++) if (P[i * S + 4] === IDX[id] && (id === "pfc" || P[i * S] < 0)) { sx += P[i * S]; sy += P[i * S + 1]; sz += P[i * S + 2]; n++; }
    cent[id] = [sx / n, sy / n, sz / n];
  });

  function create(canvas) {
    var g = canvas.getContext("2d"), W = 0, H = 0, dpr = 1;
    var yaw = -0.5, pitch = 0.12, focusId = null, focusAmt = 0, spin = 0, raf = 0, running = false, last = 0;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var opts = { cx: 0.5, cy: 0.5, scale: 1, labelSide: 1 };
    function buf() { return { a: new Float32Array(N * 3), n: 0 }; }
    var bucket = [], hot = buf(), deep = buf();
    for (var bb = 0; bb < 14; bb++) bucket.push(buf());
    function push(B, x, y, s) { var j = B.n * 3; B.a[j] = x; B.a[j + 1] = y; B.a[j + 2] = s; B.n++; }
    function rects(B) { var a = B.a; for (var j = 0, e = B.n * 3; j < e; j += 3) { var s = a[j + 2]; g.fillRect(a[j] - s / 2, a[j + 1] - s / 2, s, s); } }
    function size() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    }
    function project(x, y, z, cy_, sy_, cp, sp, k, ox, oy) {
      var X = x * cy_ - z * sy_, Z = x * sy_ + z * cy_;   // yaw
      var Y = y * cp - Z * sp; Z = y * sp + Z * cp;         // pitch
      var f = 2.8 / (2.8 + X);                              // camera on the -x side
      return [ox - Z * k * f, oy - Y * k * f, X, f];
    }
    function draw() {
      size();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, W, H);
      var k = Math.min(W, H * 1.25) * 0.9 * opts.scale, ox = W * opts.cx, oy = H * opts.cy;
      var a = yaw + spin, cy_ = Math.cos(a), sy_ = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var fi = focusId ? IDX[focusId] : -1, fc = focusId ? REGIONS[focusId].col : null, dim = 1 - 0.45 * focusAmt;
      g.globalCompositeOperation = "lighter";
      var base = 1.45 * dpr, NB = 14;
      for (var bk = 0; bk < NB; bk++) bucket[bk].n = 0;
      hot.n = 0; deep.n = 0;
      for (var i = 0; i < N; i++) {
        var o = i * S, reg = P[o + 4];
        var p = project(P[o], P[o + 1], P[o + 2], cy_, sy_, cp, sp, k, ox, oy), sz = base * p[3];
        if (reg === fi && focusAmt > 0) { push(hot, p[0], p[1], sz * 1.15); continue; }
        if (reg === IDX.amyg || reg === IDX.hipp) { push(deep, p[0], p[1], sz); continue; }
        // facing the camera? rotate the normal the same way; the camera sits on the -x side
        var nx = P[o + 5], ny = P[o + 6], nz = P[o + 7];
        var Xn = nx * cy_ - nz * sy_, Zn = nx * sy_ + nz * cy_, Xn2 = Xn; Zn = ny * sp + Zn * cp;
        var face = -Xn2, lit = face > 0 ? 0.35 + 0.65 * Math.pow(face, 0.6) : 0.13;
        var al = P[o + 3] * lit * dim;
        var bi = Math.min(NB - 1, Math.floor(al * NB / 0.95));
        push(bucket[bi], p[0], p[1], sz);
      }
      for (var b2 = 0; b2 < NB; b2++) { if (!bucket[b2].n) continue; g.fillStyle = "rgba(150,178,255," + ((b2 + 0.5) * 0.95 / NB).toFixed(3) + ")"; rects(bucket[b2]); }
      if (deep.n) { g.fillStyle = "rgba(150,170,255," + (0.14 * dim).toFixed(3) + ")"; rects(deep); }
      if (hot.n) {
        // a soft halo first, then small bright cores, so the region glows instead of looking like pixels
        var rgb = fc[0] + "," + fc[1] + "," + fc[2], ha = hot.a;
        g.fillStyle = "rgba(" + rgb + "," + (0.07 * focusAmt).toFixed(3) + ")";
        for (var j = 0, e = hot.n * 3; j < e; j += 3) { var s3 = ha[j + 2] * 3.2; g.fillRect(ha[j] - s3 / 2, ha[j + 1] - s3 / 2, s3, s3); }
        g.fillStyle = "rgba(" + rgb + "," + Math.min(1, 0.3 + 0.6 * focusAmt).toFixed(3) + ")"; rects(hot);
      }
      // the glow and the Pinel-style label for the lit region
      if (focusId && focusAmt > 0.02) {
        var cc = cent[focusId], q = project(cc[0], cc[1], cc[2], cy_, sy_, cp, sp, k, ox, oy);
        var rad = k * 0.16, grd = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], rad);
        grd.addColorStop(0, "rgba(" + fc[0] + "," + fc[1] + "," + fc[2] + "," + (0.35 * focusAmt) + ")");
        grd.addColorStop(1, "rgba(" + fc[0] + "," + fc[1] + "," + fc[2] + ",0)");
        g.fillStyle = grd; g.fillRect(q[0] - rad, q[1] - rad, rad * 2, rad * 2);
        g.globalCompositeOperation = "source-over";
        var side = opts.labelSide, lx = ox + side * k * 0.62, ly = q[1] - k * 0.22;
        if (side > 0) lx = Math.min(lx, W - 190 * dpr); else lx = Math.max(lx, 190 * dpr);
        ly = Math.max(40 * dpr, Math.min(H - 60 * dpr, ly));
        g.globalAlpha = Math.min(1, focusAmt * 1.4);
        g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.2 * dpr;
        g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(lx - side * 8 * dpr, ly); g.lineTo(lx, ly); g.stroke();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(q[0], q[1], 3.2 * dpr, 0, 2 * Math.PI); g.fill();
        g.font = "600 " + Math.round(17 * dpr) + "px Inter, system-ui, sans-serif";
        g.textAlign = side > 0 ? "left" : "right"; g.textBaseline = "middle";
        g.fillText(REGIONS[focusId].name, lx + side * 8 * dpr, ly);
        g.globalAlpha = 1;
      }
    }
    // a slow sway, at most 30 frames a second, so it breathes without draining the tab
    function loop(ts) {
      if (!running) return;
      if (ts - last >= 33) { last = ts; spin = 0.16 * Math.sin(ts / 5200); draw(); }
      raf = requestAnimationFrame(loop);
    }
    return {
      REGIONS: REGIONS,
      set: function (o) { for (var key in o) opts[key] = o[key]; },
      view: function (y, p) { yaw = y; if (p != null) pitch = p; },
      focus: function (id, amt) { focusId = id; focusAmt = amt; },
      draw: draw,
      start: function () { if (running || still) { draw(); return; } running = true; last = 0; raf = requestAnimationFrame(loop); },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      count: N
    };
  }
  window.Brain = { create: create, REGIONS: REGIONS };
})();
