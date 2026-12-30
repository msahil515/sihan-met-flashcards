#!/usr/bin/env python3
"""Build downloads/ICD-11-Diagnosis.apk (pkg com.sihan.icddx) from dx/, works offline, internet only for Drive sync, one APK
for phone and tab. Same recipe and keystore as icd11app/build.py. Raise versionCode in AndroidManifest.xml for each release.
Usage: python3 dx/build.py && node dx/test.js && python3 dxapp/build.py"""
import os, shutil, subprocess, sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from build_apk import KEYSTORE, KS_ALIAS, KS_PASS  # shared signing settings, kept in one place

HERE = Path(__file__).resolve().parent; DX = HERE.parent / "dx"
SDK = Path(os.environ.get("ANDROID_HOME", "/opt/homebrew/share/android-commandlinetools"))
BT = SDK / "build-tools" / "34.0.0"; JAR = SDK / "platforms" / "android-34" / "android.jar"
OUT = HERE.parent / "downloads" / "ICD-11-Diagnosis.apk"
W = Path("/tmp/icddx-apk-build")

def run(*c): subprocess.run([str(x) for x in c], check=True, env={**os.environ, "KSP": KS_PASS})

if W.exists(): shutil.rmtree(W)
(W / "classes").mkdir(parents=True)
shutil.copytree(HERE / "res", W / "res")
shutil.copytree(DX, W / "assets" / "www", ignore=shutil.ignore_patterns("build.py", "test.js", "sw.js", "__pycache__"))
(W / "assets/www/sihan-met-flashcards/course").mkdir(parents=True)
shutil.copy(HERE.parent / "course/drive-sync.js", W / "assets/www/sihan-met-flashcards/course")  # index.html asks for it at the site's address
for name, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
    (W / "res" / f"mipmap-{name}").mkdir()
    Image.open(DX / "icons" / "icon-512.png").resize((px, px), Image.LANCZOS).save(W / "res" / f"mipmap-{name}" / "ic_launcher.png")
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
