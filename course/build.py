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
# item 4 (12 Dec 2026): the Kannada phrasebook. kannada.json is the source (written and checked line by line,
# kit ~/sihan-fx/kannada); this writes it as a Notes book and into data.js for Tools > Kannada phrasebook.
KN = json.loads((ROOT / "course/kannada.json").read_text())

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
    "y1p1": ["mclinpsy-y1p1", "mclinpsy-perception", "mclinpsy-oldpapers", "mclinpsy-workup", "abnormal", "social", "personality", "developmental"],
    "y1p2": ["mclinpsy-y1p2", "mclinpsy-icd11", "mclinpsy-adult-adhd", "mclinpsy-seasonal", "mclinpsy-pathways", "mclinpsy-oldpapers", "abnormal"],
    "y1p3": ["mclinpsy-y1p3", "mclinpsy-oldpapers", "research"],
    "y1prac": ["mclinpsy-tests", "mclinpsy-spm", "mclinpsy-vsms", "mclinpsy-scales", "mclinpsy-workup", "mclinpsy-casewriting", "mclinpsy-proforma", "mclinpsy-icd11", "mclinpsy-adult-adhd", "mclinpsy-seasonal", "mclinpsy-perception", "psych-tests", "assessment", "unit3-psychometrics"],
    "y2p1": ["mclinpsy-y2p1", "mclinpsy-pathways", "mclinpsy-oldpapers", "pinel-figures", "biopsychology"],
    "y2p2": ["mclinpsy-y2p2", "mclinpsy-oldpapers", "therapy"],
    "y2p3": ["mclinpsy-y2p3", "mclinpsy-oldpapers", "mclinpsy-therapy", "therapy", "unit9-development"],
    "y2prac": ["mclinpsy-therapy", "mclinpsy-viva", "mclinpsy-y2p3"],
    "thesis": ["mclinpsy-thesis", "mclinpsy-y1p3"],
    "rules": ["mclinpsy-rules", "mclinpsy-thesis"],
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
    mm = re.search(r"<div>Measures</div><div>(.*?)</div>", m.group(4), re.S)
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
        n = dict(slug=slug, t=c["short"].replace(" \u2014 ", ": "), d=d.replace(" \u2014 ", ": "))
        if slug == "mclinpsy-oldpapers":  # item 6: land on this paper's group, not the book's start
            n.update(at="op-g-" + p["id"], d="The old M.Phil papers for this paper, printed as set, with a model answer to every question and a drill paper.")
        notes.append(n)
    page = dict(id=p["id"], year=p["year"], tag=p["tag"], title=p["title"], at=p["secs"][0],
                html="\n".join(parts), refs=refs, notes=notes)
    pages.append(page)
    search.append(dict(k="page", p=p["id"], t=("Year %d %s: " % (p["year"], p["tag"]) if p["year"] else "") + p["title"], x=""))

for pid, b in BOOKS["papers"].items():
    for e in b.get("get", []) + b.get("have", []) + b.get("free", []):
        search.append(dict(k="book", p=pid, t=e["t"], **({"tb": e["tb"]} if e.get("tb") else {}), x=" ".join([e.get("by", ""), e.get("ed", ""), e.get("old", "")])))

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

# ---- item 4: the Kannada phrasebook, as a Notes book and as the app's Tools > Kannada phrasebook ----
def kn_line(sid, i, it, kind):
    e = html.escape
    kn = '<p class="kk" lang="kn">%s</p><p class="kr">%s</p>' % (e(it["kn"]), e(it["ro"]))
    if kind == "ask" or it.get("say"):
        body = '<p class="kq">%s</p>' % e(it["en"]) + kn
    else:
        body = kn + '<p class="kq"><b>%s</b> %s</p>' % ("Literally:" if sid == "kn-prov" else "Means:", e(it["en"]))
    if it.get("dw"):
        body += '<p class="kd"><b>Dharwad:</b> <span lang="kn">%s</span> <i>%s</i></p>' % (e(it["dw"]), e(it["dwro"]))
    if it.get("note"):
        body += '<p class="kt">%s</p>' % e(it["note"])
    return '<div class="kp" id="%s-%d">%s</div>' % (sid, i + 1, body)


kn_secs, KNSEC = [], {}
for sec in KN["sections"]:
    if not re.fullmatch(r"kn-[a-z0-9-]+", sec["id"]) or sec["kind"] not in ("ask", "hear") or not sec["items"]:
        raise SystemExit("kannada.json: bad section " + sec.get("id", "?"))
    body = ('<p class="kin">%s</p>' % html.escape(sec["intro"]) if sec.get("intro") else "") + \
        "".join(kn_line(sec["id"], i, it, sec["kind"]) for i, it in enumerate(sec["items"]))
    kn_secs.append(dict(id=sec["id"], t=sec["title"], n=len(sec["items"]), html=body))
    KNSEC[sec["id"]] = sec
    for i, it in enumerate(sec["items"]):
        x = it["kn"] + " (" + it["ro"] + ")" + (" Dharwad: " + it["dw"] + " (" + it["dwro"] + ")" if it.get("dw") else "")
        search.append(dict(k="phrase", p=sec["id"], t=it["en"], x=x, f="%s-%d" % (sec["id"], i + 1)))
if sorted(i for g in KN["groups"] for i in g["ids"]) != sorted(KNSEC):
    raise SystemExit("kannada.json: the groups do not list every section once")
kn_how = "".join("<li><b>%s.</b> %s</li>" % (html.escape(a), html.escape(b)) for a, b in KN["how"])
kb = ['<style>\n'
      '  .kp{margin:0 0 12px;padding:10px 14px;border:1px solid var(--border);border-radius:12px;background:var(--panel)}\n'
      '  .kp p{margin:0}\n'
      '  .kp .kq{font-family:var(--sans);font-size:14.5px;line-height:1.45;color:var(--muted)}\n'
      '  .kp .kq b{color:var(--ink,inherit)}\n'
      '  .kp .kk{font-family:"Noto Sans Kannada","Tunga","Kedage",var(--sans);font-size:20px;line-height:1.55;font-weight:600;margin:3px 0 1px}\n'
      '  .kp .kr{font-family:var(--sans);font-size:15px;font-style:italic;line-height:1.45}\n'
      '  .kp .kd{font-family:var(--sans);font-size:14px;line-height:1.5;margin-top:6px}\n'
      '  .kp .kd span{font-size:16.5px}\n'
      '  .kp .kt{font-family:var(--sans);font-size:13.5px;line-height:1.5;color:var(--muted);margin-top:6px;padding-top:6px;border-top:1px dashed var(--border)}\n'
      '  .kin{font-family:var(--sans);font-size:14.5px;color:var(--muted);line-height:1.55}\n'
      '  ul.how li{margin:6px 0;line-height:1.5}\n'
      '  .nfe-article .booktoc .tgrp{margin:10px 0 0;line-height:1.6}\n'
      '</style>\n',
      "<h1>%s</h1>\n" % html.escape(KN["title"]),
      '<p class="lead">%s</p>\n' % html.escape(KN["lead"]),
      '<div class="booktoc"><b>In this book</b>\n<p class="tgrp"><a href="#kn-how">How to use it</a></p>']
for g in KN["groups"]:
    kb.append('<p class="tgrp"><b>%s:</b> %s</p>' % (html.escape(g["g"]), "; ".join(
        '<a href="#%s">%s</a>' % (i, html.escape(KNSEC[i]["title"])) for i in g["ids"])))
kb.append("</div>\n")
kb.append('<h2 id="kn-how">How to use it</h2>\n<ul class="how">%s</ul>' % kn_how)
for g in KN["groups"]:
    for i in g["ids"]:
        sec = next(x for x in kn_secs if x["id"] == i)
        kb.append('<h2 id="%s">%s</h2>\n%s' % (i, html.escape(sec["t"]), sec["html"]))
(ROOT / "notes-app/merged/mclinpsy-kannada.html").write_text("\n".join(kb) + "\n")
kannada = dict(title=KN["title"], lead=KN["lead"], how=kn_how, groups=KN["groups"],
               secs=[dict(id=x["id"], t=x["t"], n=x["n"], g=next(g["g"] for g in KN["groups"] if x["id"] in g["ids"]), html=x["html"])
                     for x in kn_secs])

# ---- item 7: viva practice. viva.json is the source (writer sets checked line by line, kit ~/sihan-fx/viva);
# the "tests" set is read off the viva questions already on the 21 test cards. Written as the Notes book
# mclinpsy-viva and into data.js for Tools > Viva practice (a say-it-then-check drill). ----
VV = json.loads((ROOT / "course/viva.json").read_text())
BOOKSRC = {}


def heading(slug, at):
    """the heading a 'more' link lands on, read off its Notes book (fails the build if the id is gone)"""
    if slug not in BOOKSRC:
        BOOKSRC[slug] = (ROOT / ("notes-app/merged/%s.html" % slug)).read_text()
    m = re.search(r'<h[234] id="%s">(.*?)</h[234]>' % re.escape(at), BOOKSRC[slug], re.S)
    if not m:
        raise SystemExit("viva.json: no id %s in %s" % (at, slug))
    t = re.sub(r"^(Long essay|Short essay|Short note): ", "", text(m.group(1)))
    return t if len(t) <= 90 else t[:90].rsplit(" ", 1)[0].rstrip(",;:(") + "..."


for s in VV["sets"]:
    if s.get("from") == "tests":  # one group per card, its dl.viva pairs as the items
        s["groups"] = []
        for t in tests:
            dl = re.search(r'<dl class="viva">(.*?)</dl>', t["html"], re.S)
            pairs = re.findall(r"<dt>(.*?)</dt>\s*<dd>(.*?)</dd>", dl.group(1), re.S) if dl else []
            if not pairs:
                raise SystemExit("test card without viva questions: " + t["id"])
            s["groups"].append(dict(t="%d. %s" % (t["n"], t["t"]),
                                    items=[dict(q=text(q), a=text(a), more=["mclinpsy-tests", t["id"]]) for q, a in pairs]))
    if s.get("from") == "scales":  # the same for the rating scale cards (Notes book mclinpsy-scales), one group per scale
        s["groups"] = [dict(t=text(m.group(2)), items=[dict(q=text(q), a=text(a), more=["mclinpsy-scales", m.group(1)])
                                                       for q, a in re.findall(r"<dt>(.*?)</dt><dd>(.*?)</dd>", m.group(3), re.S)])
                       for m in re.finditer(r'<h3 id="(sc-[a-z0-9]+)">(.*?)</h3>(.*?)(?=<h[23] id=|\Z)', (ROOT / "notes-app/merged/mclinpsy-scales.html").read_text(), re.S)
                       if "<dt>" in m.group(3)]
        s["groups"].sort(key=lambda g: "DIVA-5" in g["t"])  # added later: last, so the ids his marks are saved under stay the same
        if len(s["groups"]) != 32:
            raise SystemExit("rating scale cards: expected 32 with viva questions, found %d" % len(s["groups"]))
    n = 0
    for g in s["groups"]:
        for it in g["items"]:
            n += 1
            it["id"] = "%s-%d" % (s["id"], n)
            if it.get("more"):
                it["more"] = [it["more"][0], it["more"][1], heading(*it["more"])]
    s["n"] = n  # main.js adds every question to search from data.js viva itself (no second copy here)


def viva_item(it):
    e = html.escape
    h = '<p class="vq-q">%s</p><p class="vq-a">%s</p>' % (e(it["q"]), e(it["a"]))
    if it.get("push"):
        h += '<p class="vq-p"><b>If they push:</b> <i>%s</i> %s</p>' % (e(it["push"][0]), e(it["push"][1]))
    if it.get("trap"):
        h += '<p class="vq-t"><b>Trap:</b> %s</p>' % e(it["trap"])
    if it.get("more"):
        h += '<p class="more">More depth: <a href="../#/read/%s?at=%s">%s</a></p>' % (it["more"][0], it["more"][1], e(it["more"][2]))
    return '<div class="vq" id="%s">%s</div>' % (it["id"], h)


vb = ['<style>\n'
      '  .vq{margin:0 0 14px;padding:12px 16px;border:1px solid var(--border);border-radius:12px;background:var(--panel)}\n'
      '  .vq p{margin:0}\n'
      '  .vq .vq-q{font-weight:700;line-height:1.45}\n'
      '  .vq .vq-a{margin-top:6px;line-height:1.55}\n'
      '  .vq .vq-p,.vq .vq-t{font-family:var(--sans);font-size:14.5px;line-height:1.5;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border)}\n'
      '  .vq .more{font-family:var(--sans);font-size:13.5px;margin-top:8px}\n'
      '  .vin{font-family:var(--sans);font-size:14.5px;color:var(--muted);line-height:1.55}\n'
      '  ul.how li{margin:6px 0;line-height:1.5}\n'
      '  .nfe-article .booktoc .tgrp{margin:10px 0 0;line-height:1.6}\n'
      '</style>\n',
      "<h1>%s</h1>\n" % html.escape(VV["title"]),
      '<p class="lead">%s</p>\n' % html.escape(VV["lead"]),
      '<div class="booktoc"><b>In this book</b>\n<p class="tgrp"><a href="#v-how">How to practise</a></p>']
for yr in (1, 2):
    vb.append('<p class="tgrp"><b>Year %d:</b> %s</p>' % (yr, "; ".join(
        '<a href="#v-%s">%s</a>' % (s["id"], html.escape(s["t"])) for s in VV["sets"] if s["year"] == yr)))
vb.append("</div>\n")
vb.append('<h2 id="v-how">How to practise</h2>\n<ul class="how">%s</ul>' % "".join(
    "<li><b>%s.</b> %s</li>" % (html.escape(a), html.escape(b)) for a, b in VV["how"]))
for s in VV["sets"]:
    vb.append('<h2 id="v-%s">Year %d %s</h2>\n<p class="vin">%s</p>' % (s["id"], s["year"], html.escape(s["t"]), html.escape(s["intro"])))
    for gi, g in enumerate(s["groups"]):
        vb.append('<h3 id="v-%s-g%d">%s</h3>\n%s' % (s["id"], gi + 1, html.escape(g["t"]), "\n".join(viva_item(it) for it in g["items"])))
(ROOT / "notes-app/merged/mclinpsy-viva.html").write_text("\n".join(vb) + "\n")
viva = dict(title=VV["title"], lead=VV["lead"], how=VV["how"],
            sets=[dict(id=s["id"], p=s["p"], year=s["year"], t=s["t"], intro=s["intro"], n=s["n"], groups=s["groups"]) for s in VV["sets"]])

# ---- item 8 (16 Dec 2026): the Therapy kit. The Notes book mclinpsy-therapy is the source (kit ~/sihan-fx/therapykit,
# assemble.py writes merged/); Tools > Therapy kit lists its parts and plans, each opening the book at that plan. ----
TK_SRC = (ROOT / "notes-app/merged/mclinpsy-therapy.html").read_text()
therapy = []
for m in re.finditer(r'<h2 id="([a-z]+)">(.*?)</h2>\s*<p class="tk-d">(.*?)</p>(.*?)(?=<h2 id=|\Z)', TK_SRC, re.S):
    plans = [dict(id=h.group(1), t=text(h.group(2))) for h in re.finditer(r'<h3 id="([a-z]+-\d+)">(.*?)</h3>', m.group(4), re.S)]
    therapy.append(dict(id=m.group(1), t=text(m.group(2)), d=text(m.group(3)), plans=plans))
if len(therapy) < 16 or not all(t["plans"] for t in therapy):
    raise SystemExit("therapy kit: expected at least 16 parts, each with plans")

# ---- item 9 (17 Dec 2026 IST): the Thesis kit. The Notes book mclinpsy-thesis is the source (kit ~/sihan-fx/thesis,
# assemble.py writes merged/); Tools > Thesis kit lists its parts and sections, each opening the book at that section. ----
TH_SRC = (ROOT / "notes-app/merged/mclinpsy-thesis.html").read_text()
thesis = []
for m in re.finditer(r'<h2 id="([a-z]+)">(.*?)</h2>\s*<p class="th-d">(.*?)</p>(.*?)(?=<h2 id=|\Z)', TH_SRC, re.S):
    secs = [dict(id=h.group(1), t=text(h.group(2))) for h in re.finditer(r'<h3 id="([a-z]+-\d+)">(.*?)</h3>', m.group(4), re.S)]
    thesis.append(dict(id=m.group(1), t=text(m.group(2)), d=text(m.group(3)), secs=secs))
if len(thesis) != 7 or not all(t["secs"] for t in thesis):
    raise SystemExit("thesis kit: expected 7 parts, each with sections")

# ---- item 10 (17 Dec 2026 IST): Course rules, what RCI leaves out. The Notes book mclinpsy-rules is the source
# (merged/, hand-written from RCI's M.Clin.Psy text and RGUHS's M.Phil ordinance); Tools > Course rules lists its parts. ----
RU_SRC = (ROOT / "notes-app/merged/mclinpsy-rules.html").read_text()
rules = []
for m in re.finditer(r'<h2 id="([a-z]+)">(.*?)</h2>\s*<p class="ru-d">(.*?)</p>(.*?)(?=<h2 id=|\Z)', RU_SRC, re.S):
    secs = [dict(id=h.group(1), t=text(h.group(2))) for h in re.finditer(r'<h3 id="([a-z]+-\d+)">(.*?)</h3>', m.group(4), re.S)]
    rules.append(dict(id=m.group(1), t=text(m.group(2)), d=text(m.group(3)), secs=secs))
if len(rules) != 6 or not all(r["secs"] for r in rules):
    raise SystemExit("course rules: expected 6 parts, each with sections")

# ---- 27 Dec 2026: Notes and Books fold by what he is studying (topics.json), not by paper ----
TOPICS = json.loads((ROOT / "course/topics.json").read_text())["topics"]
arch = re.findall(r'"([a-z]+)"', re.search(r'key: "archive".*?shelves: \[(.*?)\]', (ROOT / "notes-app/app.js").read_text(), re.S).group(1))
have, plain = {}, {}
for b in BOOKS["papers"].values():
    for e in b.get("have", []):
        have[e["tb"]] = e
    for kind in ("get", "free"):
        for e in b.get(kind, []):
            plain[kind, e["t"]] = e


def once(what, listed, want):
    dup = sorted({x for x in listed if listed.count(x) > 1})
    if dup or set(listed) != set(want):
        raise SystemExit("topics.json, %s: twice %s, missing %s, unknown %s" % (what, dup, sorted(set(want) - set(listed)), sorted(set(listed) - set(want))))


once("notes", [s for t in TOPICS for s in t["notes"]], [c["slug"] for sh in NOTES_MAN["shelves"] if sh["key"] not in arch for c in sh["chapters"]])
for kind in ("get", "free"):
    once(kind, [x for t in TOPICS for x in t.get(kind, [])], [x for k, x in plain if k == kind])
keys = [b[k] for t in TOPICS for b in t.get("books", []) for k in ("n", "r") if k in b]
once("books", [k for k in keys if k in have], have)
if len(keys) != len(set(keys)):
    raise SystemExit("topics.json: a Textbooks book is listed twice")
# Notes shelves by the same topics (notes-app/app.js SUBJECTS); a topic with no Notes books has no shelf there
subj = re.findall(r'\{ key: "([a-z]+)", name: "(.*?)",.*?books: (\[.*?\]) \}', re.search(r"var SUBJECTS = \[(.*?)\n  \];", (ROOT / "notes-app/app.js").read_text(), re.S).group(1), re.S)
if [(k, n, json.loads(b)) for k, n, b in subj] != [(t["id"], t["t"], t["notes"]) for t in TOPICS if t["notes"]]:
    raise SystemExit("notes-app/app.js SUBJECTS and topics.json differ")
topics = []
for t in TOPICS:
    notes, books = [], []
    for slug in t["notes"]:
        c = notes_by[slug]
        d = c.get("blurb", "").replace(" \u2014 ", ": ")
        if len(d) > 120:
            d = d[:120].rsplit(" ", 1)[0].rstrip(",;:") + "..."
        notes.append(dict(slug=slug, t=c["short"].replace(" \u2014 ", ": "), d=d))
    for b in t.get("books", []):
        e = have.get(b.get("n")) or have.get(b.get("r")) or {}
        note = (have.get(b.get("n")) or {}).get("note") or (have.get(b.get("r")) or {}).get("note")
        books.append({k: v for k, v in dict(n=b.get("n"), r=b.get("r"), t=b.get("t") or e["t"].split(", the real book")[0], by=b.get("by") or e.get("by"), note=note).items() if v})
    topics.append(dict(id=t["id"], t=t["t"], d=t["d"], db=t.get("db"), c=t["c"], notes=notes, books=books,
                       get=[plain["get", x] for x in t.get("get", [])], free=[plain["free", x] for x in t.get("free", [])]))
nocover = [k for t in topics for k in [n["slug"] for n in t["notes"]] + [b.get("n") or b["r"] for b in t["books"]] if not (ROOT / "course/covers" / (k + ".webp")).exists()]
if nocover:
    raise SystemExit("no small cover for %s: run python3 course/covers.py" % nocover)
# every Notes book's name, for Continue reading on Home
names = {slug: c["short"].replace(" \u2014 ", ": ") for slug, c in notes_by.items()}

data = dict(built=__import__("time").strftime("%Y-%m-%d %H:%M"), pages=pages, books=BOOKS, search=search,
            tests=tests, testgroups=testgroups, kannada=kannada, viva=viva, therapy=therapy, thesis=thesis, rules=rules, topics=topics, names=names)
out = ROOT / "course/data.js"
out.write_text("/* generated by course/build.py from the Notes syllabus book + books.json; do not edit */\n"
               "window.COURSE = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("wrote", out, out.stat().st_size, "bytes;", len(pages), "pages,", len(search), "search entries,", len(tests), "test cards,",
      sum(x["n"] for x in kn_secs), "Kannada lines,",
      sum(len(p["refs"]) for p in pages), "RCI refs")
