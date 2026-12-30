#!/usr/bin/env python3
"""Build downloads/Quick-Notes.apk (pkg com.sihan.quicknotes), native, works offline, internet only for Drive sync,
one APK for phone and tab. The Google client id comes from course/drive-sync.js; with none there, sync stays off. Same recipe and keystore as icd11app/build.py. Raise versionCode in AndroidManifest.xml for each release.
Usage: python3 quicknotes-app/build.py"""
import os, re, shutil, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from build_apk import KEYSTORE, KS_ALIAS, KS_PASS  # shared signing settings, kept in one place

HERE = Path(__file__).resolve().parent
SDK = Path(os.environ.get("ANDROID_HOME", "/opt/homebrew/share/android-commandlinetools"))
BT = SDK / "build-tools" / "34.0.0"; JAR = SDK / "platforms" / "android-34" / "android.jar"
OUT = HERE.parent / "downloads" / "Quick-Notes.apk"
W = Path("/tmp/quicknotes-apk-build")

def run(*c): subprocess.run([str(x) for x in c], check=True, env={**os.environ, "KSP": KS_PASS})

if W.exists(): shutil.rmtree(W)
(W / "classes").mkdir(parents=True)
shutil.copytree(HERE / "res", W / "res")
run(BT / "aapt2", "compile", "--dir", W / "res", "-o", W / "res.zip")
run(BT / "aapt2", "link", "-o", W / "base.apk", "-I", JAR, "--manifest", HERE / "AndroidManifest.xml", "--java", W / "gen", W / "res.zip")
ID, SECRET = re.search(r'CLIENT = \{ id: "(.*?)", secret: "(.*?)" \}', (HERE.parent / "course/drive-sync.js").read_text()).groups()
(W / "gen" / "Client.java").write_text(f'package com.sihan.quicknotes;\nclass Client {{ static final String ID = "{ID}", SECRET = "{SECRET}"; }}\n')
run("javac", "-source", "8", "-target", "8", "-nowarn", "-Xlint:-options", "-bootclasspath", f"{JAR}:{BT / 'core-lambda-stubs.jar'}", "-d", W / "classes", *(HERE / "src").rglob("*.java"), *(W / "gen").rglob("*.java"))
run(BT / "d8", "--min-api", "24", "--lib", JAR, "--output", W, *(W / "classes").rglob("*.class"))
run("zip", "-qj", W / "base.apk", W / "classes.dex")
run(BT / "zipalign", "-p", "-f", "4", W / "base.apk", W / "aligned.apk")
run(BT / "apksigner", "sign", "--ks", KEYSTORE, "--ks-pass", "env:KSP", "--key-pass", "env:KSP",
    "--ks-key-alias", KS_ALIAS, "--out", OUT, W / "aligned.apk")
OUT.with_suffix(".apk.idsig").unlink(missing_ok=True)
run(BT / "apksigner", "verify", OUT)
print(f"done -> {OUT} ({OUT.stat().st_size:,} bytes)")
