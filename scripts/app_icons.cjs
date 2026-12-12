/* App icons for the three home-screen apps, drawn from the site's own brain.js (the brain made of
   points of light on the home page), so the icons match the new site (Sihan picked look A, 9 Dec 2026):
     Notes (the Library, notes-app/)          gold
     Psych Arcade (Name Lock app + APK)       orange
     Textbooks (sihan-psych-notes repo)       blue
     M.Clin.Psy (the course app, course/)     teal (added 11 Dec 2026)
   Run: NODE_PATH=~/node_modules node scripts/app_icons.cjs   (needs playwright-core + its Chromium)
   Then rebuild the Name Lock APKs (namelock-app/build.py, phone and --tab) and the Textbook Library
   (sihan-psych-notes: scripts/build.py copies scripts/icons/ into docs/). */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const ROOT = path.resolve(__dirname, "..");
const NOTES_REPO = path.join(process.env.HOME, "sihan-repos", "sihan-psych-notes");
const M = 2048; // master size; every output is scaled down from it

const TINT = { gold: [255, 196, 84], orange: [255, 128, 44], blue: [92, 156, 255], teal: [64, 214, 176] };

// kind "full": dark square with the brain inside the maskable safe circle (any + maskable + apple-touch)
// kind "fg" / "bg": the two layers of the Android adaptive icon (108dp, safe circle 66dp)
const OUT = [
  ["gold", "full", [["notes-app/icons/icon-512.png", 512], ["notes-app/icons/icon-192.png", 192],
    ["notes-app/icons/icon-512-maskable.png", 512], ["notes-app/icons/icon-192-maskable.png", 192],
    ["notes-app/icons/apple-touch-icon.png", 180]]],
  ["orange", "full", [["name-lock/app/icons/icon-512.png", 512], ["name-lock/app/icons/icon-192.png", 192],
    ["name-lock/app/icons/icon-180.png", 180], ["namelock-app/icon-legacy.png", 512]]],
  ["orange", "fg", [["namelock-app/res/drawable-nodpi/ic_fg.png", 432]]],
  ["orange", "bg", [["namelock-app/res/drawable-nodpi/ic_bg.png", 432]]],
  ["blue", "full", [[path.join(NOTES_REPO, "scripts/icons/icon-512.png"), 512],
    [path.join(NOTES_REPO, "scripts/icons/icon-192.png"), 192]]],
  ["teal", "full", [["course/icons/icon-512.png", 512], ["course/icons/icon-192.png", 192],
    ["course/icons/icon-512-maskable.png", 512], ["course/icons/icon-192-maskable.png", 192],
    ["course/icons/apple-touch-icon.png", 180]]],
];

const PAGE = `<!doctype html><body style="margin:0;background:#000">
<canvas id="b" style="width:${M}px;height:${M}px;display:block"></canvas>
<script>window.__PT = 7.6;</script><script>${fs.readFileSync(path.join(ROOT, "brain.js"), "utf8")
  .replace("var base = 1.45 * dpr", "var base = window.__PT * dpr")}</script>
<script>
var M = ${M};
function mk(n) { var c = document.createElement("canvas"); c.width = c.height = n; return c; }
// the brain at a given width fraction, centred; returns its alpha (0..1) per pixel
function brainAlpha(widthFrac) {
  var cv = document.getElementById("b"), B = Brain.create(cv);
  B.view(+(window.__YAW || -0.12), 0.1); B.focus(null, 0);
  function bbox() {
    var d = cv.getContext("2d").getImageData(0, 0, M, M).data, x0 = M, x1 = 0, y0 = M, y1 = 0;
    for (var y = 0; y < M; y += 2) for (var x = 0; x < M; x += 2) if (d[(y * M + x) * 4 + 3] > 12) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  }
  B.set({ cx: 0.5, cy: 0.5, scale: 0.6 }); B.draw();
  var b = bbox(), s = 0.6 * widthFrac * M / (b[2] - b[0]);
  // re-centre: the projection is linear in scale around (cx, cy), so shift by the scaled offset
  var dx = ((b[0] + b[2]) / 2 - M / 2) * s / 0.6, dy = ((b[1] + b[3]) / 2 - M / 2) * s / 0.6;
  B.set({ cx: 0.5 - dx / M, cy: 0.5 - dy / M, scale: s }); B.draw();
  return cv;
}
function render(tint, kind) {
  var frac = kind === "full" ? 0.68 : 0.58, src = brainAlpha(frac);
  var glow = mk(M), g = glow.getContext("2d");
  g.filter = "blur(" + Math.round(M * 0.018) + "px)"; g.drawImage(src, 0, 0);
  var A = src.getContext("2d").getImageData(0, 0, M, M).data, G = g.getImageData(0, 0, M, M).data;
  var out = mk(M), o = out.getContext("2d"), img = o.createImageData(M, M), P = img.data;
  var bgIn = [tint[0] * 0.16 + 10, tint[1] * 0.16 + 10, tint[2] * 0.16 + 12], bgOut = [6, 6, 8];
  for (var y = 0; y < M; y++) for (var x = 0; x < M; x++) {
    var i = (y * M + x) * 4, a = Math.min(1, A[i + 3] / 255 * 1.3), gl = G[i + 3] / 255 * 0.55;
    var hot = Math.max(0, a - 0.55) / 0.45 * 0.6;               // the brightest folds run toward white
    var col = [0, 1, 2].map(function (c) { return tint[c] + (255 - tint[c]) * hot; });
    if (kind === "fg") {                                         // transparent layer: points + their glow
      var al = Math.min(1, a + gl * (1 - a));
      for (var c = 0; c < 3; c++) P[i + c] = al ? (col[c] * a + tint[c] * gl * (1 - a)) / al : 0;
      P[i + 3] = al * 255; continue;
    }
    var r = Math.hypot(x - M / 2, y - M / 2) / (M * 0.72), t = Math.min(1, r);
    var bg = [0, 1, 2].map(function (c) { return bgIn[c] + (bgOut[c] - bgIn[c]) * t; });
    for (var c2 = 0; c2 < 3; c2++) {
      var v = kind === "bg" ? bg[c2] : bg[c2] + tint[c2] * gl * (1 - a) + (col[c2] - bg[c2]) * a;
      P[i + c2] = Math.min(255, v);
    }
    P[i + 3] = 255;
  }
  o.putImageData(img, 0, 0);
  return out;
}
// halve until close, then one last step: keeps the points crisp instead of aliased
function scale(c, n) {
  while (c.width / 2 >= n) { var h = mk(c.width / 2), x = h.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, h.width, h.width); c = h; }
  var f = mk(n), fx = f.getContext("2d"); fx.imageSmoothingQuality = "high"; fx.drawImage(c, 0, 0, n, n);
  return f.toDataURL("image/png").split(",")[1];
}
window.makeIcons = function (tint, kind, sizes) {
  var big = render(tint, kind); return sizes.map(function (n) { return scale(big, n); });
};
</script></body>`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ||
    path.join(process.env.HOME, "Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium") });
  const page = await browser.newPage({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 1 });
  await page.setContent(PAGE);
  for (const [tint, kind, outs] of OUT) {
    const pngs = await page.evaluate(([t, k, s]) => window.makeIcons(t, k, s), [TINT[tint], kind, outs.map((o) => o[1])]);
    outs.forEach(([file, n], j) => {
      const abs = path.isAbsolute(file) ? file : path.join(ROOT, file);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, Buffer.from(pngs[j], "base64"));
      console.log(`${tint} ${kind} ${n}px -> ${abs}`);
    });
  }
  await browser.close();
})();
