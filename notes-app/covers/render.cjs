/* Renders the Notes app's covers to notes-app/covers/<slug>.webp (480x720), plus a contact sheet for a look.
   Run from anywhere: NODE_PATH=~/node_modules node notes-app/covers/render.cjs [--sheet out.png] [slug ...]
   Needs the Textbooks cover kit (~/sihan-repos/sihan-psych-notes/scripts/covers/art.js), brain.js, playwright-core's
   Chromium and cwebp. Then python3 notes-app/build_app.py is not needed: app.js finds covers by slug (covers.json). */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");
const HERE = __dirname, HOME = process.env.HOME;
const TB = path.join(HOME, "sihan-repos/sihan-psych-notes/scripts/covers/art.js");
const BRAIN = path.join(HERE, "..", "..", "brain.js");
const FILES = ["kit.js", "live.js", "archive.js"].map(f => path.join(HERE, f)).filter(f => fs.existsSync(f));
const TMP = fs.mkdtempSync("/tmp/notes-covers-");
(async () => {
  let args = process.argv.slice(2), sheet = null;
  if (args[0] === "--sheet") { sheet = args[1]; args = args.slice(2); }
  const b = await chromium.launch({ executablePath: process.env.CHROME || path.join(HOME, "Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium") });
  const page = await b.newPage({ viewport: { width: 1700, height: 1700 }, deviceScaleFactor: 1 });
  const errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await page.setContent(`<!doctype html><body style="margin:0;background:#000">
<canvas id="brain" style="width:1600px;height:1600px;display:block;position:absolute;left:0;top:0;visibility:hidden"></canvas>
<script>${fs.readFileSync(BRAIN, "utf8").replace("var base = 1.45 * dpr", "var base = 5.2 * dpr")}</script>
<script>${fs.readFileSync(TB, "utf8")}</script><script>Covers.label("NOTES");</script>
${FILES.map(f => `<script>${fs.readFileSync(f, "utf8")}</script>`).join("\n")}</body>`);
  await page.evaluate(() => document.fonts.ready);
  if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
  const keys = args.length ? args : await page.evaluate(() => Notes.keys());
  for (const k of keys) {
    const url = await page.evaluate(k => { const c = document.createElement("canvas"); Covers.draw(c, k); return c.toDataURL("image/png"); }, k);
    const png = path.join(TMP, k + ".png");
    fs.writeFileSync(png, Buffer.from(url.split(",")[1], "base64"));
    execFileSync("cwebp", ["-quiet", "-q", "80", "-m", "6", "-resize", "480", "720", png, "-o", path.join(HERE, k + ".webp")]);
    console.log(k, Math.round(fs.statSync(path.join(HERE, k + ".webp")).size / 1024) + " KB");
  }
  if (errs.length) console.error("page errors:", errs.join("\n"));
  if (sheet) {
    const imgs = keys.map(k => `<figure><img src="data:image/webp;base64,${fs.readFileSync(path.join(HERE, k + ".webp")).toString("base64")}"><figcaption>${k}</figcaption></figure>`).join("");
    await page.setViewportSize({ width: 1500, height: 1200 });
    await page.setContent(`<body style="margin:0;padding:16px;background:#111;display:grid;grid-template-columns:repeat(8,1fr);gap:14px;font:11px sans-serif;color:#888">
<style>figure{margin:0}img{width:100%;border-radius:3px 7px 7px 3px;box-shadow:0 8px 20px rgba(0,0,0,.7)}</style>${imgs}</body>`);
    await page.screenshot({ path: sheet, fullPage: true });
    console.log("sheet:", sheet);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
