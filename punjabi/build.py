#!/usr/bin/env python3
"""Builds punjabi/dist/punjabi.html: one file with code, fonts and audio inside.
Audio is Google Translate's free Punjabi voice, fetched once into punjabi/audio-cache/."""
import base64, hashlib, json, pathlib, re, subprocess, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).parent
CACHE = ROOT / "audio-cache"
FONTS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files/hub-fonts/")

def texts():
    js = (ROOT / "content.js").read_text() + (ROOT / "app.js").read_text().split("var NAMES = ")[1].split(";\n")[0].join(["\nvar NAMES=", ";"])
    js += """
var out = [];
UNITS.forEach(u => { u.words.concat(u.phrases).forEach(w => out.push(w[0])); });
TALKS.forEach(t => t[0].forEach(l => out.push(l[1])));
Object.values(VOWELS).forEach(v => out.push(v[3]));
Object.values(NAMES).forEach(n => out.push(n));
console.log(JSON.stringify([...new Set(out)]));"""
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)

def clip(t):
    f = CACHE / (hashlib.sha1(t.encode()).hexdigest()[:16] + ".mp3")
    if not f.exists():
        url = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pa&q=" + urllib.parse.quote(t)
        data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read()
        f.write_bytes(data)
        time.sleep(0.3)
    return base64.b64encode(f.read_bytes()).decode()

def main():
    CACHE.mkdir(exist_ok=True)
    audio = {t: clip(t) for t in texts()}
    faces = ""
    for fam, name in (("Gloock", "Gloock-Regular.ttf"), ("Schibsted Grotesk", "SchibstedGrotesk-VF.ttf")):
        p = FONTS / name
        if p.exists():
            faces += "@font-face{font-family:'%s';font-weight:100 900;src:url(data:font/ttf;base64,%s)}\n" % (fam, base64.b64encode(p.read_bytes()).decode())
    js = "".join("<script>\n%s\n</script>\n" % (ROOT / n).read_text() for n in ("content.js", "srs.js"))
    html = ('<!DOCTYPE html>\n<html lang="en-GB" data-theme="dark"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#0C0B0D">'
            '<title>Punjabi</title><meta name="claude:search" content="A Punjabi course in short daily lessons, in the style of Duolingo: Gurmukhi letters, words, phrases and short talks in Doabi speech, with sound, tracing, speaking and spaced review. Dark purple phone app."><style>\n' + faces + (ROOT / "style.css").read_text() + '</style></head><body>\n'
            + (ROOT / "body.html").read_text() + js
            + "<script>window.AUDIO=" + json.dumps(audio, ensure_ascii=False, separators=(",", ":")) + ";</script>\n"
            + "<script>\n" + (ROOT / "app.js").read_text() + "\n</script></body></html>\n")
    out = ROOT / "dist"; out.mkdir(exist_ok=True)
    (out / "punjabi.html").write_text(html)
    print(len(audio), "clips,", len(html) // 1024, "KB")

main()
