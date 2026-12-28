#!/usr/bin/env python3
"""Write source.js: the ICD-11 text the app shows behind each rule, from the checked ICD-11 Clinical Notes text
(~/sihan-fx/icd11easy/v2/1.txt to 7.txt), and for sleep and sexual problems WHO's own words from the ICD-11 list (~/sihan-fx/dx/v16/sleep.json, v17/sexual.json). Only the disorders rules.js names. Then stamp sw.js. Run: python3 dx/build.py"""
import hashlib, html, json, pathlib, re, subprocess
H = pathlib.Path(__file__).resolve().parent; KIT = pathlib.Path.home() / "sihan-fx/icd11easy/v2"
want = set(json.loads(subprocess.run(["node", "-e", 'require("./terms.js"); require("./questions.js"); require("./symptoms.js"); require("./rules.js"); console.log(JSON.stringify(DX.list.map(d => d.src).filter(Boolean)))'], cwd=H, capture_output=True, text=True, check=True).stdout)) | set(re.findall(r'src: "([^"]+)"', (H / "rules.js").read_text())) | {"Depressive episode", "Manic episode", "Mixed episode", "Hypomanic episode"}
out, cur = {}, None
fmt = lambda t: re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(t.strip(), quote=False))
for n in range(1, 8):
    for ln in (KIT / f"{n}.txt").read_text().splitlines():
        if ln.startswith("# "): cur = None
        elif ln.startswith("@ "):
            t, c = [x.strip() for x in ln[2:].split("|")[:2]]
            cur = out.setdefault(t, {"c": c, "b": []}) if t in want else None
        elif cur is not None and ln.strip():
            m = re.match(r"(C#|- |D:|S~|S\||H-|H\+|X\||M:)(.*)", ln); assert m, ln
            k, v = m.group(1).strip(), m.group(2)
            cur["b"].append([k] + ([fmt(x) for x in v.split("|", 1)] if k in ("S|", "X|") else [fmt(v)]))
for f in ("v16/sleep.json", "v17/sexual.json"): out.update({k: v for k, v in json.loads((pathlib.Path.home() / "sihan-fx/dx" / f).read_text()).items() if k in want})
assert want == set(out), want - set(out)
(H / "source.js").write_text("var DXSRC = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
files = re.findall(r'"([\w./-]+)"', re.search(r"var FILES = \[(.*?)\]", (H / "sw.js").read_text(), re.S).group(1))
h = hashlib.sha1(b"".join((H / f).read_bytes() for f in files)).hexdigest()[:8]
(H / "sw.js").write_text(re.sub(r'CACHE = "icddx-[^"]*"', f'CACHE = "icddx-{h}"', (H / "sw.js").read_text()))
print(len(out), "disorders of source text,", (H / "source.js").stat().st_size, "bytes, cache", h)
