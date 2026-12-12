#!/usr/bin/env python3
"""Build data.js for the M.Clin.Psy app (course/).

The syllabus text comes straight from the Notes book notes-app/content/mclinpsy-syllabus.html
(read off RCI's own PDF, 11 Dec 2026), so the two never drift: edit that book, rerun this.
The book picks per paper live in books.json (latest editions, checked 11 Dec 2026).
Notes links point at books already in the Notes app (titles read from its manifest.json).

Run: python3 course/build.py   (then bump nothing: sw.js shows the saved copy and fetches the new one in the background, so it shows on the next open)
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SYL = (ROOT / "notes-app/content/mclinpsy-syllabus.html").read_text()
NOTES_MAN = json.loads((ROOT / "notes-app/manifest.json").read_text())
BOOKS = json.loads((ROOT / "course/books.json").read_text())
# item 2 (12 Dec 2026): the 21 test cards. The Notes book is the source; the app shows the same cards under Tools.
TESTS_SRC = (ROOT / "notes-app/merged/mclinpsy-tests.html").read_text()

# Home rows, in course order. secs = the syllabus sections (h2 ids) shown on the page.
PAGES = [
    dict(id="y1p1", year=1, tag="Paper I", title="Psychosocial Foundations of Behavior and Psychopathology", secs=["y1p1"]),
    dict(id="y1p2", year=1, tag="Paper II", title="Psychiatry", secs=["y1p2"]),
    dict(id="y1p3", year=1, tag="Paper III", title="Statistics and Research Methodology", secs=["y1p3"]),
    dict(id="y1prac", year=1, tag="Practical", title="Assessments, the 21 core tests, Placement I and the 5 diagnostic records",
         secs=["y1prac", "y1place", "y1rec"]),
    dict(id="y2p1", year=2, tag="Paper I", title="Biological Determinants of Behavior and Neuropsychology", secs=["y2p1"]),
    dict(id="y2p2", year=2, tag="Paper II", title="Behavioral Medicine", secs=["y2p2"]),
    dict(id="y2p3", year=2, tag="Paper III", title="Psychotherapy and Counseling", secs=["y2p3"]),
    dict(id="y2prac", year=2, tag="Practical", title="Clinical Placement II and the 5 therapy records", secs=["y2place", "y2rec"]),
    dict(id="thesis", year=2, tag="Thesis", title="The research thesis", secs=["thesis"]),
    dict(id="rules", year=0, tag="Rules", title="Marks, attendance, leave and what RCI leaves out", secs=["marks", "rules", "gaps"]),
]

# Notes books that cover each page, best first. All of these are already in the Notes app.
NOTES = {
    "y1p1": ["abnormal-barlow-durand", "mclinpsy-workup", "abnormal", "social", "personality", "developmental"],
    "y1p2": ["dsm5tr", "abnormal", "abnormal-barlow-durand"],
    "y1p3": ["statistics", "research-stats", "research"],
    "y1prac": ["mclinpsy-tests", "mclinpsy-workup", "psych-tests", "assessment", "unit3-psychometrics"],
    "y2p1": ["pinel", "pinel-figures", "biopsychology"],
    "y2p2": ["therapy"],
    "y2p3": ["therapy", "unit9-development"],
}


def section(sid):
    m = re.search(r'<h2 id="%s">(.*?)</h2>(.*?)(?=<h2 id=|</article>)' % sid, SYL, re.S)
    if not m:
        raise SystemExit("syllabus section missing: " + sid)
    return html.unescape(re.sub(r"<[^>]+>", "", m.group(1))), m.group(2)


def split_refs(body):
    """Pull the 'References (as RCI lists them)' block out of a paper; return (body, [refs])."""
    refs = []
    m = re.search(r'<h3>(?:Essential references|References)[^<]*</h3>\s*<ul class="refs">(.*?)</ul>', body, re.S)
    if m:
        refs = [r.strip() for r in re.findall(r"<li>(.*?)</li>", m.group(1), re.S)]
        body = body[:m.start()] + body[m.end():]
    return body, refs


def text(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


# the cards in RCI's order (card n = core test n), and the groups from the book's contents box
tests = []
for m in re.finditer(r'<h2 id="(t-[a-z0-9-]+)">(\d+)\. (.*?)</h2>(.*?)(?=<h2 id=|\Z)', TESTS_SRC, re.S):
    mm = re.search(r"<th>Measures</th><td>(.*?)</td>", m.group(4), re.S)
    meas = text(mm.group(1)) if mm else ""
    if len(meas) > 120:
        meas = meas[:120].rsplit(" ", 1)[0].rstrip(",;:(") + "..."
    tests.append(dict(id=m.group(1), n=int(m.group(2)), t=html.unescape(m.group(3)), m=meas, html=m.group(4).strip()))
if [t["n"] for t in tests] != list(range(1, 22)):
    raise SystemExit("test cards: expected cards 1 to 21 in order")
testgroups = [dict(g=g.group(1), ids=re.findall(r'href="#(t-[a-z0-9-]+)"', g.group(2)))
              for g in re.finditer(r'<p class="tgrp"><b>(.*?):</b> (.*?)</p>', TESTS_SRC)]
if sorted(i for g in testgroups for i in g["ids"]) != sorted(t["id"] for t in tests):
    raise SystemExit("test cards: the contents box does not list every card once")


def link_tests(body):
    """Year 1 Practical: each of RCI's 21 core tests opens its card."""
    def ol(m):
        lis = re.findall(r"<li>(.*?)</li>", m.group(1), re.S)
        if len(lis) != len(tests):
            raise SystemExit("core test list and cards differ in count")
        return '<ol class="tests">' + "".join('<li><a href="#/tools/tests/%s">%s</a></li>' % (t["id"], li)
                                             for t, li in zip(tests, lis)) + "</ol>"
    return re.sub(r'<ol class="tests">(.*?)</ol>', ol, body, flags=re.S)


notes_by = {}
for sh in NOTES_MAN["shelves"]:
    for c in sh["chapters"]:
        notes_by[c["slug"]] = c

pages, search = [], []
for p in PAGES:
    parts, refs = [], []
    for sid in p["secs"]:
        h2, body = section(sid)
        body, r = split_refs(body)
        refs += r
        head = '<h2 class="sec" id="s-%s">%s</h2>' % (sid, html.escape(h2)) if len(p["secs"]) > 1 else ""
        parts.append(head + body.strip())
        # one search entry per unit, so a topic search lands on the right paper
        for um in re.finditer(r'<p class="unit"><b class="u">(.*?)</b>(.*?)</p>', body, re.S):
            search.append(dict(k="unit", p=p["id"], t=text(um.group(1)).rstrip(":"), x=text(um.group(2))))
        for tm in re.finditer(r'<ol class="tests">(.*?)</ol>', body, re.S):
            for t, li in zip(tests, re.findall(r"<li>(.*?)</li>", tm.group(1), re.S)):
                search.append(dict(k="test", p=p["id"], t=text(li), c=t["id"], x="one of the 21 core tests"))
        parts[-1] = link_tests(parts[-1])
    notes = []
    for slug in NOTES.get(p["id"], []):
        c = notes_by.get(slug)
        if not c:
            raise SystemExit("notes book missing: " + slug)
        d = c.get("blurb", "")
        if len(d) > 160:
            d = d[:160].rsplit(" ", 1)[0].rstrip(",;:") + "..."
        notes.append(dict(slug=slug, t=c["short"].replace(" \u2014 ", ": "), d=d.replace(" \u2014 ", ": ")))
    page = dict(id=p["id"], year=p["year"], tag=p["tag"], title=p["title"], at=p["secs"][0],
                html="\n".join(parts), refs=refs, notes=notes)
    pages.append(page)
    search.append(dict(k="page", p=p["id"], t=("Year %d %s: " % (p["year"], p["tag"]) if p["year"] else "") + p["title"], x=""))

for pid, b in BOOKS["papers"].items():
    for e in b.get("get", []) + b.get("have", []) + b.get("free", []):
        search.append(dict(k="book", p=pid, t=e["t"], x=" ".join([e.get("by", ""), e.get("ed", ""), e.get("old", "")])))

# ---- the same book list as a Notes book (M.Clin.Psy Course shelf), so it reads offline in Notes too ----
def li(e, kind):
    who = (" " + html.escape(e["by"])) if e.get("by") else ""
    if kind == "have":
        ed = "In Textbooks" + (": " + html.escape(e["ed"]) if e.get("ed") else "")
    elif kind == "free":
        ed = 'Free: <a href="%s">%s</a>' % (html.escape(e["url"]), html.escape(e.get("ed") or "official copy"))
    else:
        ed = html.escape(e["ed"])
    note = (" " + html.escape(e["note"])) if e.get("note") else ""
    return "<li><b>%s</b>%s. <i>%s.</i>%s</li>" % (html.escape(e["t"]), who, ed, note)


nb = ['<style>\n  .refs li{font-size:14.5px;line-height:1.5;margin:3px 0}\n  .bl li{margin:6px 0;line-height:1.5}\n'
      '  .src-note{font-family:var(--sans);font-size:13px;color:var(--muted);line-height:1.6;margin:8px 0 14px}\n</style>\n',
      "<h1>M.Clin.Psy Books, Paper by Paper</h1>\n",
      '<p class="lead">%s</p>\n' % html.escape(BOOKS["intro"]),
      '<div class="booktoc"><b>In this book</b><ol>']
listed = [p for p in pages if p["id"] in BOOKS["papers"]]
nb += ['<li><a href="#bk-%s">%s</a></li>' % (p["id"], html.escape(("Year %d %s: " % (p["year"], p["tag"])) + p["title"])) for p in listed]
nb.append("</ol></div>\n")
for p in listed:
    b = BOOKS["papers"][p["id"]]
    nb.append('<h2 id="bk-%s">Year %d %s: %s</h2>' % (p["id"], p["year"], p["tag"], html.escape(p["title"])))
    for kind, head in (("get", "Get these"), ("have", "Already in the Textbooks app"), ("free", "Free online")):
        if b.get(kind):
            nb.append("<h3>%s</h3>\n<ul class=\"bl\">%s</ul>" % (head, "".join(li(e, kind) for e in b[kind])))
    if b.get("note"):
        nb.append("<p>%s</p>" % html.escape(b["note"]))
    if p["refs"]:
        nb.append("<h3>RCI's full list for this paper (%d titles, as RCI prints them)</h3>\n<ul class=\"refs\">%s</ul>"
                  % (len(p["refs"]), "".join("<li>%s</li>" % r for r in p["refs"])))
nb.append('<h2 id="source">Source</h2>\n<p class="src-note">%s</p>' % html.escape(BOOKS["source"]))
(ROOT / "notes-app/merged/mclinpsy-books.html").write_text("\n".join(nb) + "\n")

data = dict(built=__import__("time").strftime("%Y-%m-%d %H:%M"), pages=pages, books=BOOKS, search=search,
            tests=tests, testgroups=testgroups)
out = ROOT / "course/data.js"
out.write_text("/* generated by course/build.py from the Notes syllabus book + books.json; do not edit */\n"
               "window.COURSE = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("wrote", out, out.stat().st_size, "bytes;", len(pages), "pages,", len(search), "search entries,", len(tests), "test cards,",
      sum(len(p["refs"]) for p in pages), "RCI refs")
