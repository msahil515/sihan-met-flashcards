#!/usr/bin/env python3
"""
Build downloads/Tests.apk: a native Android app (pkg com.sihan.tests) that runs
every mock on the site, grouped by college, game-style and fully offline. Same
wrapper recipe as namelock-app/build.py (own icon, splash, haptics, back button).

Bundled payload (assets/www): tests-app/* + take/{data-*.js, speak.js} under www/take,
so the app's "../take/..." script paths resolve both on the site and in the APK.

Needs: JDK, Android build-tools 34 + platforms;android-34 (homebrew
android-commandlinetools), Pillow, and the shared keystore from build_apk.py.
Usage: python3 testsapp/build.py          (phone, portrait-locked)
       python3 testsapp/build.py --tab    (tab: downloads/Tests-Tab.apk, same package,
       rotates with the device incl. keyboard dock, so it installs over the phone build)
       python3 testsapp/build.py --s6     (Galaxy Tab S6: downloads/Tests-TabS6.apk, same package,
       locked to portrait, no restart on keyboard dock, tags its WebView user agent so
       tests-app/app.css applies the html.s6 sizes; phone and S11 builds never get them)
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import ota  # noqa: E402

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SDK = Path(os.environ.get("ANDROID_HOME", "/opt/homebrew/share/android-commandlinetools"))
BT = SDK / "build-tools" / "34.0.0"
JAR = SDK / "platforms" / "android-34" / "android.jar"
KEYSTORE = Path(os.environ.get("SIHAN_MET_KEYSTORE", Path.home() / ".sihan-met-keystore" / "sihan-met.jks"))
KS_PASS = os.environ.get("SIHAN_MET_KS_PASS", "sihanmet2026")
KS_ALIAS = os.environ.get("SIHAN_MET_KS_ALIAS", "sihanmet")
TAB = "--tab" in sys.argv
S6 = "--s6" in sys.argv
OUT = ROOT / "downloads" / ("Tests-TabS6.apk" if S6 else "Tests-Tab.apk" if TAB else "Tests.apk")
W = Path("/tmp/tests-apk-build" + ("-s6" if S6 else "-tab" if TAB else ""))


def run(*cmd):
    print("  $", " ".join(str(c) for c in cmd))
    subprocess.run([str(c) for c in cmd], check=True)


def legacy_icon(size):
    """PNG launcher icon for Android 7.x (no adaptive icons): same sheet + tick as ic_fg.xml."""
    s = size / 108
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(24 * s), fill="#0B8C8A")
    d.rounded_rectangle([32 * s, 28 * s, 76 * s, 80 * s], radius=int(6 * s), fill="white")
    d.line([40 * s, 39 * s, 62 * s, 39 * s], fill="#BFE3E2", width=int(4 * s))
    d.line([40 * s, 47 * s, 56 * s, 47 * s], fill="#BFE3E2", width=int(4 * s))
    d.line([42 * s, 62 * s, 50 * s, 70 * s, 65 * s, 53 * s], fill="#0B8C8A", width=int(7 * s), joint="curve")
    d.ellipse([65 * s, 21 * s, 83 * s, 39 * s], fill="#FFC93C")
    return im


def main():
    if W.exists():
        shutil.rmtree(W)
    res, assets, cls = W / "res", W / "assets" / "www", W / "classes"
    shutil.copytree(HERE / "res", res)
    for name, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        (res / f"mipmap-{name}").mkdir()
        legacy_icon(px * 4).resize((px, px), Image.LANCZOS).save(res / f"mipmap-{name}" / "ic_launcher.png")
    for a, src in ota.payload("tests"):  # same file list the live-site OTA manifest uses
        (assets / a).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, assets / a)
    (W / "assets" / "ota-base.json").write_text(ota.dump(ota.manifest("tests")))  # what this APK ships with
    shutil.copy2(ROOT / "admissions" / "watch.json", W / "assets" / "watch.json")  # Countdown widget, until it first syncs

    manifest = HERE / "AndroidManifest.xml"
    if TAB:  # only difference from the phone build: free rotation, no restart on keyboard dock
        m = manifest.read_text()
        m = m.replace('screenOrientation="portrait"', 'screenOrientation="fullSensor"')
        m = m.replace('keyboardHidden|', 'keyboardHidden|keyboard|navigation|')
        assert "fullSensor" in m and "|keyboard|" in m
        manifest = W / "AndroidManifest.xml"
        manifest.write_text(m)
    src = HERE / "src"
    if S6:  # stays portrait-locked like the phone build; keyboard dock + user agent tag only
        m = manifest.read_text().replace('keyboardHidden|', 'keyboardHidden|keyboard|navigation|')
        assert 'screenOrientation="portrait"' in m and "|keyboard|" in m
        manifest = W / "AndroidManifest.xml"
        manifest.write_text(m)
        src = W / "src"
        shutil.copytree(HERE / "src", src)
        act = src / "com" / "sihan" / "tests" / "MainActivity.java"
        j = act.read_text().replace('UA_TAG = "";', 'UA_TAG = " SihanTabS6";')
        assert 'UA_TAG = " SihanTabS6";' in j
        act.write_text(j)

    print("[1/4] resources")
    run(BT / "aapt2", "compile", "--dir", res, "-o", W / "res.zip")
    run(BT / "aapt2", "link", "-o", W / "base.apk", "-I", JAR, "--manifest", manifest,
        "-A", W / "assets", "--java", W / "gen", W / "res.zip")  # gen/: R.java for the widget layouts

    print("[2/4] java -> dex")
    cls.mkdir()
    srcs = [str(p) for p in [*src.rglob("*.java"), *(W / "gen").rglob("*.java")]]
    run("javac", "-source", "8", "-target", "8", "-nowarn", "-Xlint:-options", "-bootclasspath", JAR, "-d", cls, *srcs)
    run(BT / "d8", "--min-api", "24", "--lib", JAR, "--output", W, *[str(p) for p in cls.rglob("*.class")])
    run("zip", "-qj", W / "base.apk", W / "classes.dex")

    print("[3/4] align + sign")
    run(BT / "zipalign", "-p", "-f", "4", W / "base.apk", W / "aligned.apk")
    OUT.parent.mkdir(exist_ok=True)
    run(BT / "apksigner", "sign", "--ks", KEYSTORE, "--ks-pass", f"pass:{KS_PASS}", "--key-pass", f"pass:{KS_PASS}",
        "--ks-key-alias", KS_ALIAS, "--out", OUT, W / "aligned.apk")
    idsig = OUT.with_suffix(".apk.idsig")
    if idsig.exists():
        idsig.unlink()

    print("[4/4] verify")
    run(BT / "apksigner", "verify", "--verbose", OUT)
    print(f"done -> {OUT} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
