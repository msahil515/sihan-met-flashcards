#!/usr/bin/env python3
"""Turn the verified WHO extractions (mms_b.pkl, blocks.pkl) into the app's data files.
Text is copied through untouched; this only splits, links and labels it.
Usage: python3 export.py <dir with the two pickles>   ->  www/mms.json, www/cddr.json"""
import collections, html, json, pickle, re, sys
from pathlib import Path

src = Path(sys.argv[1]); out = Path(__file__).resolve().parent / "www"
st = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t or "")).strip()
norm = lambda t: re.sub(r"[^a-z0-9]", "", st(t).lower())

# ---- all of ICD-11 (MMS)
E = pickle.load(open(src / "mms_b.pkl", "rb"))
KIND = {"chapter": 0, "block": 1, "category": 2}
mms, stack, codes = [], [], {}
for i, e in enumerate(E):
    stack = stack[:e["depth"]]
    r = [e["code"], e["title"], KIND[e["kind"]], stack[-1] if stack else -1, e["b"]]
    if e["kind"] == "block" and e.get("range"): r.append(e["range"])
    if e["kind"] == "chapter": r.append(e["ch"])
    if e["code"]: codes[e["code"]] = i
    mms.append(r); stack.append(i)
assert len(mms) == 37052 and len(codes) == sum(bool(e["code"]) for e in E)

# ---- WHO misprints in the CDDR: (page, printed code, start of printed title) -> right code in the 2026-01 table
WRONG = [(59, "6B80", "Elimination disorder", "6C0Z"),
         (232, "6A61.9", "", "6A61.8"), (232, "6A61.A", "", "6A61.9"), (233, "6A61.Y", "", "6A61.A"),
         (233, "6A61.Z", "", "6A61.Y"), (233, "6A61.8", "", "6A61.Z"),
         (49, "6C49.70", "", "6C49.60"), (50, "6C4D.70", "", "6C4D.60"),
         (53, "6C40.71", "Volatile", "6C4B.71"), (53, "6C48.71", "Caffeine", "6C48.40"), (68, "6C48.71", "Caffeine", "6C48.40"),
         (53, "6C49.71", "Hallucinogen", "6C49.61"), (53, "6C4D.71", "Dissociative", "6C4D.61"),
         (600, "6D63", "Frontotemporal", "6D83"), (708, "PJ5B", "Unintentional", "PB5B"),
         (739, "QE9Y", "Other specified problems associated with harmful", "QE8Y"),
         (739, "QE9Z", "Problems associated with harmful", "QE8Z")]
B, _, _ = pickle.load(open(src / "blocks.pkl", "rb"))
hit = collections.Counter()
for b in B:
    c = b.get("code") or b.get("c")
    if not c or b["k"] == "tb": continue
    for n, (p, bad, t, good) in enumerate(WRONG):
        if b["p"] == p and (c == bad or p in (49, 50) and c.startswith(bad)) and st(b["t"]).startswith(t):
            b["bad"] = good + c[len(bad):]; hit[n] += 1
miss = [WRONG[n] for n in range(len(WRONG)) if not hit[n]]
print("misprint rows matched", dict(hit), "NOT matched", miss)

# ---- CDDR: one document per heading (h1, h2) or disorder bar (hd)
JOIN = ("on the intellectual, conceptual", "is applicable only to certain substances")  # sentences WHO's layout breaks in two
blocks = []
for b in B:
    if b["k"] == "h4" and b["t"] == "2" and b["p"] == 16: fn2 = True; continue  # footnote mark of the References heading
    if b["k"] == "p" and b["t"].startswith(JOIN) and blocks[-1]["k"] == "p":
        blocks[-1]["t"] += " " + b["t"]; continue
    blocks.append(dict(b))
# ---- headings and labels that WHO's layout breaks over several lines: join the lines, same words, same order
SPLIT = [(651, "Secondary mental or behavioural syndromes associated with", 2), (747, "Contact with health services for reasons", 3)]
for p, t, n in SPLIT:
    i = next(i for i, b in enumerate(blocks) if b["p"] == p and b["t"] == t and b["k"] in ("h3", "hd") and not b.get("code"))
    x = blocks[i + 1:i + n]
    blocks[i]["t"] += " " + x[-1]["t"] + ("<sup>8</sup>" if p == 747 else "")  # 8 = its footnote mark
    del blocks[i + 1:i + n]
i = next(i for i, b in enumerate(blocks) if b["p"] == 211 and b["t"].startswith("depressive episode manic"))
assert st(blocks[i]["t"]) == "depressive episode manic episode mixed episode hypomanic episode."
blocks[i:i + 1] = [{**blocks[i], "k": "li", "l": 1, "t": t} for t in ("depressive episode", "manic episode", "mixed episode", "hypomanic episode.")]
LABEL = ("Lead for protocol design", "Data platform development", "Participants at the planning")
i = 0
while i < len(blocks):   # credits tables (pp. 821 to 834): "Lead for protocol design" / "and data analysis:" sit beside the names
    b = blocks[i]
    if b["p"] >= 821 and b["k"] == "h5" and b["t"].startswith(LABEL) and not st(b["t"]).endswith(":"):
        j = next((j for j in range(i + 1, min(i + 16, len(blocks))) if blocks[j]["k"] != "p"), None)
        if j and blocks[j]["k"] == "h5": b["t"] += " " + blocks.pop(j)["t"]; continue
    i += 1
secs, docs = [], []
for b in blocks:
    k = b["k"]
    if k == "h1" and b["p"] == 16: k = "h2"  # References sit inside the Introduction
    if k in ("h1", "h2") or k == "hd" and st(secs[-1]["t"]) != "List of categories":
        t = b["t"] + ("<sup>2</sup>" if b["p"] == 16 and b["t"] == "References" else "")
        if k == "h1": secs.append({"t": t, "p": b["p"], "d": []})
        secs[-1]["d"].append(len(docs))
        d = {"s": len(secs) - 1, "t": t, "p": b["p"], "k": k, "b": []}
        for a, z in (("code", "c"), ("bad", "bad"), ("g", "g")):
            if b.get(a): d[z] = b[a]
        docs.append(d); continue
    r = {"k": k, "p": b["p"]}
    if b.get("t"): r["t"] = b["t"].strip()
    if k == "hd": r["g"] = 1 if b.get("g") else 0
    for a, z in (("code", "c"), ("c", "c"), ("l", "l"), ("g", "g"), ("box", "x"), ("bad", "bad")):
        if b.get(a): r[z] = b[a]
    if k == "tb": r["r"] = b["rows"]
    docs[-1]["b"].append(r)

# ---- which CDDR document (and heading inside it) describes a code
where = {}
def put(code, d, a, title):
    if code not in codes: return
    same = norm(title) == norm(mms[codes[code]][1])
    if code not in where or same and not where[code][2]: where[code] = (d, a, same)
for di, d in enumerate(docs):
    if st(secs[d["s"]]["t"]) == "List of categories" or secs[d["s"]]["p"] >= 753: continue
    for part in re.split(r"\s*/\s*", d.get("bad") or d.get("c") or ""): put(part, di, -1, d["t"])
    for j, r in enumerate(d["b"]):
        if r["k"] == "h3" and r.get("c"):
            for part in re.split(r"\s*/\s*", r.get("bad") or r["c"]): put(part, di, j, r["t"])
# headings WHO prints without the code
for code, sec in (("6D10", "Personality disorders and related traits"), ("6A25", "Specifier scales for symptomatic")):
    where[code] = (next(x["d"][0] for x in secs if st(x["t"]).startswith(sec)), -1, True)
for c in codes:  # a parent WHO never heads on its own (6A80, 6D11, 6D86) opens at its first sub-code
    if c not in where and c + ".0" in where: where[c] = where[c + ".0"]
link = {c: [v[0], v[1]] for c, v in where.items() if c[0] != "X"}
# page -> first place on that page that starts a document, else the first block on it
pages = {}
first = {}
for di, d in enumerate(docs):
    first.setdefault(d["p"], [di, -1]) 
for di, d in enumerate(docs):
    for j, r in enumerate(d["b"]): pages.setdefault(r["p"], [di, j])
for p, v in first.items(): pages[p] = v
for p in range(1, 835): pages.setdefault(p, pages[p - 1] if p > 1 else [0, -1])  # inside a long table: the table itself
print(len(secs), "sections", len(docs), "docs", len(link), "codes linked to CDDR")
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
(out / "mms.json").write_text(dump(mms))
(out / "cddr.json").write_text(dump({"secs": secs, "docs": docs, "link": link, "pages": pages}))
for f in ("mms.json", "cddr.json"): print(f, (out / f).stat().st_size)
