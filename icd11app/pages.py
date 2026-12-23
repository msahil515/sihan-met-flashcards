#!/usr/bin/env python3
"""Write www/misprints.html and www/about.html. Every quoted misprint is checked against the data first."""
import html, json, re
from pathlib import Path
W = Path(__file__).resolve().parent / "www"
C = json.loads((W / "cddr.json").read_text()); M = json.loads((W / "mms.json").read_text())
T = {e[0]: e[1] for e in M if e[0]}
st = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t or ""))
by = {}
for d in C["docs"]:
    by.setdefault(d["p"], []).append((d.get("c") or "") + " " + st(d["t"]))
    for b in d["b"]:
        by.setdefault(b["p"], []).append((b.get("c") or "") + " " + st(b.get("t")) + " " + (st(html.unescape(str(b["r"]))) if b.get("r") else ""))
def on(p, s): assert any(s in x for x in by[p]), (p, s, by[p][:5])

CODES = [  # page, printed code, printed title, code in the 2026-01 table
 (49, "6C49.700", "with depressive symptoms", "6C49.60"), (50, "6C4D.700", "depressive symptoms", "6C4D.60"),
 (53, "6C40.71", "Volatile inhalant-induced anxiety disorder", "6C4B.71"),
 (53, "6C48.71", "Caffeine-induced anxiety disorder", "6C48.40"), (68, "6C48.71", "Caffeine-induced anxiety disorder", "6C48.40"),
 (53, "6C49.71", "Hallucinogen-induced anxiety disorder", "6C49.61"),
 (53, "6C4D.71", "Dissociative drug-induced anxiety disorder", "6C4D.61"),
 (59, "6B80", "Elimination disorder, unspecified", "6C0Z"),
 (232, "6A61.9", "Bipolar type II disorder, currently in partial remission, most recent episode depressive", "6A61.8"),
 (232, "6A61.A", "Bipolar type II disorder, currently in partial remission, most recent episode unspecified", "6A61.9"),
 (233, "6A61.Y", "Bipolar type II disorder, currently in full remission", "6A61.A"),
 (233, "6A61.Z", "Other specified bipolar type II disorder", "6A61.Y"),
 (233, "6A61.8", "Bipolar type II disorder, unspecified", "6A61.Z"),
 (600, "6D63", "Frontotemporal dementia", "6D83"), (708, "PJ5B", "Unintentional neglect", "PB5B"),
 (739, "QE9Y", "Other specified problems associated with harmful or traumatic events", "QE8Y"),
 (739, "QE9Z", "Problems associated with harmful or traumatic events, unspecified", "QE8Z")]
WORDS = [(7, "to be major step forward", "to be a major step forward"), (42, "unspecified specified psychoactive", "unspecified psychoactive"),
 (53, "unspecified specified psychoactive", "unspecified psychoactive"), (196, "6A25.2&XS255", "6A25.2&XS25"), (263, "anothewr", "another"),
 (265, "Agoraphonia", "Agoraphobia"), (655, "bythe", "by the"), (665, "thromboembolis", "thromboembolism"), (711, "spouse of partner", "spouse or partner"),
 (749, "exposure to exposure to radiation", "exposure to radiation"), (749, "exposure to exposure to tobacco smoke", "exposure to tobacco smoke")]
rows = ""
for p, c, t, good in CODES:
    on(p, c + " "); on(p, t); assert good in T, good
    extra = {49: " (all four, .700 to .70Z)", 50: " (all four, .700 to .70Z)"}.get(p, "")
    say = {49: "Hallucinogen-induced mood disorder, " + t, 50: "Dissociative drug-induced mood disorder, " + t}.get(p, t)
    pat = {49: "6C49.60, as in the heading above them", 50: "6C4D.60, as in the heading above them"}.get(p, good)
    rows += f'<a href="#/p/{p}"><span>{html.escape(say)}{extra}<small>p. {p}: printed <b>{c}</b>, code table <b>{pat}</b></small></span></a>'
w = ""
for p, a, b in WORDS:
    on(p, a); w += f'<a href="#/p/{p}"><span>{html.escape(a)}<small>p. {p}: should read “{html.escape(b)}”</small></span></a>'
gone = ["6C40.700", "6C91.1Z", "QE51.10", "QE30.4"]
assert not any(g in T for g in gone)
(W / "misprints.html").write_text(f'''<h1>WHO misprints</h1>
<p class="note">The app keeps WHO's text exactly as printed, mistakes included. These are the ones found while comparing the CDDR book with WHO's own code table (version 2026-01). There may be small spelling slips not listed here.</p>
<p class="lab">Wrong code printed</p><div class="list">{rows}</div>
<p class="lab">Wrong word printed</p><div class="list">{w}</div>
<p class="lab">Codes in the CDDR but not in the 2026-01 code table</p>
<p>Mood episode sub-codes with a sixth character (6C40.700 and the same pattern for other substances), 6C91.1Z, QE51.10 to QE51.13 and QE30.4. These are not marked as misprints; the table just does not carry them.</p>
<p class="lab">Different wording</p>
<p>The CDDR and the code table sometimes name the same disorder differently, for example 6B23 is “{html.escape(T["6B23"])}” in the table and “Hypochondriasis (health anxiety disorder)” in the CDDR. Both are WHO's.</p>
''')
(W / "about.html").write_text('''<h1>Sources and licence</h1>
<p>Everything you read here is copied from two WHO publications. Nothing is summarised, reworded or added to the text. The app adds only links, search, page numbers and the WHO misprint tags.</p>
<p class="lab">Mental health text</p>
<p>Clinical descriptions and diagnostic requirements for ICD-11 mental, behavioural and neurodevelopmental disorders. Geneva: World Health Organization; 2024. Licence: CC BY-NC-ND 3.0 IGO.</p>
<p>Pages xv and 1 to 834 are included in full. The cover, contents list, copyright page and back cover are left out. Page numbers match the printed book.</p>
<p class="lab">All ICD-11 codes</p>
<p>International Classification of Diseases, Eleventh Revision (ICD-11), World Health Organization (WHO) 2019/2021 https://icd.who.int/browse11. Licensed under Creative Commons Attribution-NoDerivatives 3.0 IGO licence (CC BY-ND 3.0 IGO).</p>
<p>Release 2026-01 of ICD-11 for Mortality and Morbidity Statistics: all 28 chapters and 37,052 entries, with every description, inclusion, exclusion, coded elsewhere list and coding note from the print edition.</p>
<p class="lab">Not included</p>
<p>WHO's Reference Guide (coding rules), the online index of synonyms, the lists of extension codes allowed for each disorder, and the ICD-10 mapping tables outside mental health. The CDDR's own ICD-10 crosswalk for mental disorders is included.</p>
<p class="lab">Use</p>
<p>For personal, non-commercial study. This is not a WHO app and WHO has not endorsed it. It needs no internet and collects nothing.</p>
''')
print("pages ok")
