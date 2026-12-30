#!/usr/bin/env python3
"""Build downloads/ICD-11.apk (pkg com.sihan.icd11): WHO's ICD-11 mental health manual (CDDR) and the
whole ICD-11 code table, offline, no permissions. One APK for phone and tab. Same recipe and keystore
as testsapp/build.py. Data: export.py then pages.py (www/*.json, www/*.html) before this.
Usage: python3 icd11app/build.py"""
import os, re, shutil, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from build_apk import KEYSTORE, KS_ALIAS, KS_PASS  # shared signing settings, kept in one place

HERE = Path(__file__).resolve().parent
SDK = Path(os.environ.get("ANDROID_HOME", "/opt/homebrew/share/android-commandlinetools"))
BT = SDK / "build-tools" / "34.0.0"; JAR = SDK / "platforms" / "android-34" / "android.jar"
OUT = HERE.parent / "downloads" / "ICD-11.apk"
W = Path("/tmp/icd11-apk-build")

def run(*c): subprocess.run([str(x) for x in c], check=True, env={**os.environ, "KSP": KS_PASS})

def legacy_icon(px):
    """PNG icon for Android 7 (no adaptive icons)."""
    n = 432; s = n / 72; im = Image.new("RGBA", (n, n)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, n - 1, n - 1], radius=96, fill="#7A2459")
    P = lambda *v: [((x - 18) * s, (y - 18) * s) for x, y in v]
    d.polygon(P((28, 31), (44, 32), (52, 36), (52, 78), (44, 74), (28, 73)), fill="white")
    d.polygon(P((80, 31), (64, 32), (56, 36), (56, 78), (64, 74), (80, 73)), fill="white")
    for x in (35.5, 63.5): d.line(P((x, 46), (x + 6.5, 41.5), (x + 6.5, 63)), fill="#7A2459", width=30, joint="curve")
    return im.resize((px, px), Image.LANCZOS)

if W.exists(): shutil.rmtree(W)
(W / "classes").mkdir(parents=True)
shutil.copytree(HERE / "res", W / "res"); shutil.copytree(HERE / "www", W / "assets" / "www")
# the picture maps (icd-map/), without their audio: this app has no internet permission, and 218 MB is too much to ship
M = HERE.parent / "icd-map"
shutil.copytree(M, W / "assets" / "www" / "icd-map", ignore=shutil.ignore_patterns("audio", "sw.js", "offline.json"))
idx = W / "assets/www/icd-map/index.html"; idx.write_text(re.sub(r"(Open the map), \d+ min audio", r"\1", idx.read_text()))
(W / "assets/www/cases/fonts").mkdir(parents=True); shutil.copy(HERE.parent / "cases/fonts/inter-var.woff2", W / "assets/www/cases/fonts")
for name, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
    (W / "res" / f"mipmap-{name}").mkdir(); legacy_icon(px).save(W / "res" / f"mipmap-{name}" / "ic_launcher.png")
run(BT / "aapt2", "compile", "--dir", W / "res", "-o", W / "res.zip")
run(BT / "aapt2", "link", "-o", W / "base.apk", "-I", JAR, "--manifest", HERE / "AndroidManifest.xml", "-A", W / "assets", W / "res.zip")
run("javac", "-source", "8", "-target", "8", "-nowarn", "-Xlint:-options", "-bootclasspath", JAR, "-d", W / "classes", *(HERE / "src").rglob("*.java"))
run(BT / "d8", "--min-api", "24", "--lib", JAR, "--output", W, *(W / "classes").rglob("*.class"))
run("zip", "-qj", W / "base.apk", W / "classes.dex")
run(BT / "zipalign", "-p", "-f", "4", W / "base.apk", W / "aligned.apk")
run(BT / "apksigner", "sign", "--ks", KEYSTORE, "--ks-pass", "env:KSP", "--key-pass", "env:KSP",
    "--ks-key-alias", KS_ALIAS, "--out", OUT, W / "aligned.apk")
OUT.with_suffix(".apk.idsig").unlink(missing_ok=True)
run(BT / "apksigner", "verify", OUT)
print(f"done -> {OUT} ({OUT.stat().st_size:,} bytes)")
