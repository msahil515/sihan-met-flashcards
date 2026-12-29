#!/usr/bin/env python3
"""Check data.js, then stamp sw.js so phones pick up the change. Run: python3 cases/build.py"""
import hashlib, pathlib, re, subprocess
H = pathlib.Path(__file__).resolve().parent
subprocess.run(["node", "check.js"], cwd=H, check=True)
subprocess.run(["node", "--check", "app.js"], cwd=H, check=True)
sw = (H / "sw.js").read_text()
files = re.findall(r'"([\w./-]+)"', re.search(r"var FILES = \[(.*?)\]", sw, re.S).group(1))
h = hashlib.sha1(b"".join((H / f).read_bytes() for f in files)).hexdigest()[:8]
(H / "sw.js").write_text(re.sub(r'CACHE = "icdcases-[^"]*"', f'CACHE = "icdcases-{h}"', sw))
print("cache", h)
