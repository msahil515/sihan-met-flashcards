#!/usr/bin/env python3
"""The pen drive copy for a PC with no internet (Sihan, 1 Jan 2027: the hospital PC blocks GitHub).

  python3 course/pendrive.py OUT_DIR     writes OUT_DIR/MClinPsy/ and OUT_DIR/MClinPsy-pendrive.zip

START.html opens five things: the case history tick list, the Kannada phrasebook, the test cards, the Notes books in
topics.json and the ICD-11 maps. A page opened from a drive can't fetch files, run a service worker or look inside a
frame loaded from another file, so the books are written as .js files that hand their page over, and the few lines that
relied on any of that are swapped below. Every swap must match exactly once, or the build stops.
Other people use that PC: nothing that holds patient details or personal files goes in (logbook, genogram, ICD-11
Diagnosis, Your files, Textbooks, Drive sync, pen marks), and nothing is saved there: ticks and reading places go in
sessionStorage, which Edge empties when the tab is closed."""
import json, pathlib, re, shutil, sys, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1]).resolve() / "MClinPsy"
F = OUT / "files"
NEW_TAB = ' target="_blank" rel="noopener"'


def read(p): return (ROOT / p).read_text(encoding="utf-8")


def write(p, s):
    p = F / p
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(s, encoding="utf-8")


def copy(src, dst):
    (F / dst).parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(ROOT / src, F / dst)


def swap(s, pairs):
    for a, b in pairs:
        assert s.count(a) == 1, f"{s.count(a)} matches for: {a[:90]}"
        s = s.replace(a, b)
    return s


def part(s, a, b):
    """s from the line holding a up to the line holding b"""
    assert s.count(a) == 1, a
    i = s.rindex("\n", 0, s.index(a)) + 1
    return s[i:s.rindex("\n", 0, s.index(b, i)) + 1]


# Windows 7 and 8.1 stop at Edge 109, which has no color-mix(): the map drawings went black and the coloured boxes went
# plain. Mixing with transparent is the same as rgba(), so a colour is also kept as its three numbers (--c and --c3);
# the maps only ever mix two fixed colours, so those are worked out here.
def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def mix(a, pct, b):
    """color-mix(in oklab, a pct%, b) as a hex colour"""
    def lab(h):
        r, g, b = [(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (v / 255 for v in rgb(h))]
        l, m, s = [v ** (1 / 3) for v in (.4122214708 * r + .5363325363 * g + .0514459929 * b,
                   .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b)]
        return (.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
                .0259040371 * l + .7827717662 * m - .808675766 * s)
    L, A, B = [x * pct / 100 + y * (100 - pct) / 100 for x, y in zip(lab(a), lab(b))]
    l, m, s = (L + .3963377774 * A + .2158037573 * B) ** 3, (L - .1055613458 * A - .0638541728 * B) ** 3, (L - .0894841775 * A - 1.291485548 * B) ** 3
    out = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
           -.0041960863 * l - .7034186147 * m + 1.707614701 * s)
    return "#" + "".join("%02x" % round(255 * min(1, max(0, 12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055))) for v in out)


def boxes(h):
    """a book's coloured boxes without color-mix()"""
    if "color-mix(" not in h:
        return h
    h = re.sub(r"(--c[A-Z]):(#[0-9a-f]{6})", lambda m: f"{m[0]};{m[1]}3:" + ",".join(map(str, rgb(m[2]))), h)
    h = re.sub(r"--([cy]):var\((--c[A-Z])\)", r"--\1:var(\2);--\g<1>3:var(\g<2>3)", h)
    h = re.sub(r"color-mix\(in srgb,var\(--([cy])\) (var\(--\w+\)|\d+%),transparent\)", r"rgba(var(--\g<1>3),\2)", h)
    h = re.sub(r"fill:color-mix\(in srgb,currentColor (\d+)%,transparent\)", r"fill:currentColor;fill-opacity:\1%", h)
    h = re.sub(r"color-mix\(in srgb,currentColor (\d+)%,transparent\)", r"rgba(128,128,128,\1%)", h)
    assert "color-mix(" not in h
    return h


def js(o): return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


if OUT.exists():
    shutil.rmtree(OUT)
F.mkdir(parents=True)

# nothing is kept on the PC
write("nosave.js", '/* ticks and reading places last until the tab is closed, and are never kept on this PC */\n'
      'Object.defineProperty(window, "localStorage", { value: window.sessionStorage });\n')

# ---------- tick list, Kannada, test cards: the same code as the app, only those screens ----------
m = read("course/main.js")
d = read("course/data.js")
data = json.loads(d[d.index("{"):d.rindex("}") + 1])
app = "".join([
    next(l + "\n" for l in m.split("\n") if l.startswith("  function col(rgb)")),
    part(m, "  function esc(s) {", "  function pageName(p)"),
    part(m, "  function notesLink(slug, at)", "  /* the units of a paper in order"),
    part(m, "  var TESTS = C.tests", "  /* item 8: the Therapy kit"),
    part(m, "  var KN = C.kannada", "  /* item 7: viva practice"),
    part(m, "  var HX = [", "  function calc() {"),
])
app = app.replace('href="#/tools">&#8249; Tools', 'href="../../START.html">&#8249; Home').replace(NEW_TAB, "")
write("app/app.js", '''/* made by course/pendrive.py from course/main.js */
(function () {
  "use strict";
  var C = window.COURSE, main = document.getElementById("main"), NOTES = "../notes/index.html";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, TABC = { tools: "185,140,255" };
  var $ = function (id) { return document.getElementById(id); };
''' + app + '''  function route() {
    var h = location.hash.replace(/^#\\//, "").split("?"), a = h[0].split("/"), f = /(?:^|&)f=([^&]*)/.exec(h[1] || "");
    if (a[1] === "tests") main.innerHTML = a[2] ? testCard(a[2]) : testsList();
    else if (a[1] === "kn") main.innerHTML = a[2] ? knSec(a[2], { f: f && decodeURIComponent(f[1]) }) : knList();
    else main.innerHTML = hxView();
    window.scrollTo({ top: 0, behavior: "instant" });
    if (main.querySelector(".hx")) { hxLooks(); hxNext(hxOn.length > 0); }
  }
  addEventListener("hashchange", route);
  route();
})();
''')
write("app/data.js", "window.COURSE = " + js({k: data[k] for k in ("tests", "testgroups", "kannada")}) + ";\n")
for f in ["hx.js", "icons/icon-192.png", *("fonts/" + p.name for p in (ROOT / "course/fonts").iterdir())]:
    copy("course/" + f, "app/" + f)
write("app/style.css", swap(read("course/style.css"), [("@view-transition { navigation: auto; }\n", "")]))
write("app/index.html", '''<!doctype html>
<html lang="en" class="js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M.Clin.Psy</title>
<link rel="icon" href="icons/icon-192.png">
<link rel="stylesheet" href="style.css">
</head>
<body>
<main id="main"></main>
<script src="../nosave.js"></script>
<script src="data.js"></script>
<script src="hx.js"></script>
<script src="app.js"></script>
</body>
</html>
''')

# ---------- Notes: the books in topics.json, without the Archive ----------
slugs = [n for t in json.loads(read("course/topics.json"))["topics"] for n in t["notes"]]
man = json.loads(read("notes-app/manifest.json"))
for sh in man["shelves"]:
    sh["chapters"] = [c for c in sh["chapters"] if c["slug"] in slugs]
man["shelves"] = [sh for sh in man["shelves"] if sh["chapters"]]
books = [c for sh in man["shelves"] for c in sh["chapters"]]
assert sorted(c["slug"] for c in books) == sorted(slugs)
man["chapters"], man["words"] = len(books), sum(int(c["words"]) for c in books)
write("notes/manifest.js", "window.PEN = { manifest: " + js(man) + ", book: {}, wait: {} };\n")
write("notes/search.js", "PEN.search = " + js([x for x in json.loads(read("notes-app/search-full.json")) if x["slug"] in slugs]) + ";\n")

dropped = {}


def link(m):
    """a link to another included page is pointed at it; one to a page that isn't here becomes plain text"""
    tag, href, body = m[1], m[2], m[3]
    b = re.match(r"(?:\.\./|/sihan-met-flashcards/notes-app/)(#/(?:read|b)/([\w.-]+).*)", href)
    maps = re.match(r"/sihan-met-flashcards/notes-app/#/maps(?:/([a-z-]+))?$", href)
    kn = re.match(r"/sihan-met-flashcards/course/(#/tools/kn/.*)", href)
    if href.startswith("#") or "' +" in href or (href.startswith("https://") and "github.io" not in href):
        return m[0]
    if b and b[2] in slugs:
        new = "index.html" + b[1]
    elif maps:
        new = "../maps/index.html" + ("#" + maps[1] if maps[1] else "")
    elif kn:
        new = "../app/index.html" + kn[1]
    elif href == "/sihan-met-flashcards/notes-app/":
        new = "index.html"
    else:
        dropped[href] = dropped.get(href, 0) + 1
        return "<span>" + body + "</span>"
    return tag.replace('href="' + href + '"', 'href="' + new + '"') + body + "</a>"


for s in slugs:
    h = read(f"notes-app/content/{s}.html")
    h = re.sub(r'(<a\b[^>]*?href="([^"]*)"[^>]*>)(.*?)</a>', link, h, flags=re.S)
    h = h.replace('href="../../notes-style.css"', 'href="notes-style.css"').replace('href="../book.css"', 'href="book.css"') \
         .replace('href="../reader.css"', 'href="reader.css"').replace("/sihan-met-flashcards/notes/", "").replace("../../pinel-figures/", "").replace("../notes-app/figs/", "figs/")
    left = re.findall(r"""(?:src|href)=["'](?:/|\.\./\.\./)[^"']*""", h)
    assert not left, (s, left[:3])
    # the popover picks a term's meaning by the page's path, which a page handed over this way doesn't have
    h = h.replace("<head>", f'<head><script>window.PENPATH="/sihan-met-flashcards/notes-app/content/{s}.html"</script>', 1)
    h = boxes(h)
    write(f"notes/content/{s}.js", f"PEN.book[{js(s)}] = {js(h)};\n")
    if (ROOT / f"notes-app/covers/{s}.webp").exists():
        copy(f"notes-app/covers/{s}.webp", f"notes/covers/{s}.webp")

a = read("notes-app/app.js")
a = re.sub(r"\btb: \[\[.*?\]\]", "tb: []", a)
a = swap(a, [
    ('  fetch("manifest.json", { cache: "no-cache" })\n    .then(function (r) { return r.json(); })\n',
     '''  /* a page opened from a drive can't fetch, so each file is a script that fills PEN */
  function pen(file, get) {
    return PEN.wait[file] || (PEN.wait[file] = new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = file; s.onload = function () { ok(get()); }; s.onerror = no;
      document.head.appendChild(s);
    }));
  }
  function penBook(slug) { return pen("content/" + slug + ".js", function () { return PEN.book[slug]; }); }
  Promise.resolve(PEN.manifest)
'''),
    ('    fetch("content/" + slug + ".html")\n      .then(function (r) { return r.text(); })\n', "    penBook(slug)\n"),
    ('json("search-full.json").catch(function () { return json("search-index.json"); }).then(got)',
     'pen("search.js", function () { return PEN.search; }).then(got)'),
    (''' src="content/' + esc(slug) + '.html"></iframe>\'''', "></iframe>'"),
    ('    FRAME.addEventListener("load", onFrameLoad);\n',
     '    FRAME.addEventListener("load", onFrameLoad);\n    var frame = FRAME;\n'
     '    penBook(slug).then(function (t) { if (frame === FRAME) frame.srcdoc = t; });\n'),
    ('''      app.innerHTML = '<iframe class="mapf" title="ICD-11 maps" src="/sihan-met-flashcards/icd-map/' + (m[1] ? "#" + m[1] : "") + '"></iframe>';\n''',
     '      location.replace("../maps/index.html" + (m[1] ? "#" + m[1] : ""));\n'),
    ('href="/sihan-met-flashcards/course/#/" target="_blank" rel="noopener" aria-label="M.Clin.Psy app"', 'href="../../START.html" aria-label="Home"'),
    ("""'<a class="sv-all" href="/sihan-met-flashcards/course/#/search/' + encodeURIComponent(q) + '">Search Textbooks and the app too' + icon("fwd") + '</a>'""", '""'),
])
# the Archive's two ways in
a, n = re.subn(r"""    h \+= '<a class="arc-row" href="#/s/archive".*?</a>';\n""", "", a, flags=re.S); assert n == 1
a, n = re.subn(r"""'<a class="s-item s-arc'.*?</a></nav>'""", "'</nav>'", a, flags=re.S); assert n == 1
write("notes/app.js", a)

h = read("notes-app/index.html")
h = swap(h, [
    ('<link rel="manifest" href="manifest.webmanifest">\n', ""),
    ('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n', ""),
    ('<script src="marks.js"></script>\n', ""),
    ('<script src="book-skin.js"></script>', '<script src="../nosave.js"></script>\n<script src="book-skin.js"></script>'),
    ('<script src="app.js"></script>', '<script src="manifest.js"></script>\n<script src="app.js"></script>'),
    # no pen marks or updates here
    ("</head>", "<style>#mkBtn, #tabMarks, #updBtn { display: none !important; }</style>\n</head>"),
    ('<a href="/sihan-met-flashcards/course/#/" target="_blank" rel="noopener"', '<a href="../../START.html"'),
])
h = re.sub(r'<link rel="preload"[^>]*>\n', "", h)
h = re.sub(r'  <a href="/sihan-met-flashcards/course/#/(?:books|tools)".*?</a>\n', "", h)
h = h[:h.index('<script>\nif ("serviceWorker"')] + "</body>\n</html>\n"
assert "sihan-met" not in h
write("notes/index.html", h)
for f in ["app.css", "look.css", "book.css", "reader.css", "book-skin.js", "flip.js", "icons/icon-192.png", *("fonts/" + p.name for p in (ROOT / "notes-app/fonts").iterdir())]:
    copy("notes-app/" + f, "notes/" + f)
copy("notes-style.css", "notes/notes-style.css")
# the Notes screens around the books: plain tints where color-mix() is missing
with open(F / "notes/look.css", "a", encoding="utf-8") as f:
    f.write('''
@supports not (color: color-mix(in srgb, red, red)) {
  mark { background: rgba(255, 190, 60, .4); }
  .d-toc .here a, .toc a.active, .fh.on, .rb:hover, .rb.on { background: rgba(128, 128, 128, .22); }
  .scrub input[type=range]::-webkit-slider-runnable-track { background: linear-gradient(90deg, var(--c) var(--fill, 0%), rgba(128, 128, 128, .35) var(--fill, 0%)); }
}
''')
for f in ("term-popover.css", "term-glossary.js"):
    copy("notes/" + f, "notes/" + f)
write("notes/term-popover.js", swap(read("notes/term-popover.js"), [("location.pathname.toLowerCase()", "window.PENPATH.toLowerCase()")]))
for f in set(re.findall(r'"src":"(figs/[^"]+)"', (F / "notes/content/pinel-figures.js").read_text(encoding="utf-8").replace('\\"', '"'))):
    copy("notes-app/" + f, "notes/" + f)

# ---------- ICD-11 maps, without the audio (208 MB) ----------
SW = '  if ("serviceWorker" in navigator && !window.Native) navigator.serviceWorker.register("sw.js");\n'
for p in sorted((ROOT / "icd-map").glob("*.html")):
    h = p.read_text(encoding="utf-8").replace('href="./', 'href="index.html').replace("../cases/icons/icon-192.png", "../app/icons/icon-192.png")
    h = h.replace("<head>", '<head>\n<script src="../nosave.js"></script>', 1)
    h = re.sub(r'if ?\("serviceWorker" in navigator[^;]*;', "", h)
    assert "serviceWorker" not in h, p.name
    h = re.sub(r'--c:(#[0-9a-f]{6});--h:(#[0-9a-f]{6})', lambda m: f"{m[0]};--w:{mix(m[2], 78, m[1])};--l:{mix(m[2], 38, m[1])};"
               f"--mb:{mix(m[2], 22, m[1])};--mk:{mix(m[1], 60, '#ffffff')}", h)
    write("maps/" + p.name, h)
write("maps/map.js", swap(read("icd-map/map.js"), [("if (!A || window.Native) return;", "return;"), (SW, "")]))
write("maps/chart.js", swap(read("icd-map/chart.js"), [
    (SW, ""), ("host = parent !== window && parent.MAPS_HOME;", "host = null;"), ("if (window.Native || host)", "if (out)"), ('"../index.html"', '"../../START.html"')]))
for f in ("map.css", "mode.js"):
    write("maps/" + f, read("icd-map/" + f).replace("../cases/fonts/", "../app/fonts/"))
write("maps/chart.css", swap(read("icd-map/chart.css").replace("../cases/fonts/", "../app/fonts/"), [
    (" --w: color-mix(in oklab, var(--h) 78%, var(--c)); --l: color-mix(in oklab, var(--h) 38%, var(--c));", ""),
    ("color-mix(in oklab, var(--h) 22%, var(--c))", "var(--mb)"), ("color-mix(in oklab, var(--c) 60%, #fff)", "var(--mk)")]))

# ---------- START ----------
TILES = [
    ("files/app/index.html#/tools/hx", "255,123,71", "Case history tick list", "What to ask, in order, with the Kannada and how to report it"),
    ("files/app/index.html#/tools/kn", "255,96,84", "Kannada phrasebook", "What to say, and what patients mean"),
    ("files/app/index.html#/tools/tests", "48,209,88", "Test cards", "All 21 core tests: give, score, read"),
    ("files/notes/index.html", "255,214,10", "Notes", f"{len(books)} books, with search"),
    ("files/maps/index.html", "90,200,250", "ICD-11 maps", "Every group on one page"),
]
(OUT / "START.html").write_text('''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M.Clin.Psy</title>
<link rel="icon" href="files/app/icons/icon-192.png">
<style>
@font-face { font-family: "Inter"; src: url("files/app/fonts/inter-var.woff2") format("woff2"); font-weight: 100 900; }
body { margin: 0; min-height: 100vh; background: #000; color: #f5f5f7; font: 17px/1.45 "Inter", system-ui, sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 9vh 24px 48px; }
h1 { font-size: 46px; letter-spacing: -.03em; margin: 0 0 28px; }
a { display: block; margin: 0 0 12px; padding: 20px 22px; border-radius: 18px; text-decoration: none; color: inherit;
  background: linear-gradient(100deg, rgba(var(--c), .2), rgba(var(--c), .06)); border: 1px solid rgba(var(--c), .3); }
a:hover, a:focus-visible { border-color: rgb(var(--c)); outline: none; }
b { display: block; font-size: 21px; color: rgb(var(--c)); }
span, p { color: #a1a1a6; }
p { margin: 26px 0 0; font-size: 15px; }
</style>
</head>
<body>
<main>
<h1>M.Clin.Psy.</h1>
''' + "".join(f'<a href="{u}" style="--c:{c}"><b>{t}</b><span>{s}</span></a>\n' for u, c, t, s in TILES) + '''<p>Works with no internet. Ticks and reading places are cleared when you close the tab.</p>
</main>
</body>
</html>
''', encoding="utf-8")

z = OUT.parent / "MClinPsy-pendrive.zip"
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for p in sorted(OUT.rglob("*")):
        if p.is_file():
            zf.write(p, p.relative_to(OUT.parent))
print(len(books), "books;", sum(1 for p in OUT.rglob("*") if p.is_file()), "files;", round(z.stat().st_size / 1e6, 1), "MB zip")
print("links to pages that aren't in the copy, now plain text:", dropped)
