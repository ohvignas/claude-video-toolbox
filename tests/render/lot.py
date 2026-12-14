#!/usr/bin/env python3
"""Rendu de contrôle d'un lot de presets, monté directement depuis library/composition.template.html (bloc 3D compris).

Chaque preset occupe un plan de --dur s, l'un après l'autre, sur fond-uni (piste 0). « id/sous » monte le preset sous-jacent
« sous » dans le même plan, en dessous (ex. fuite-de-lumiere/fond-degrade, pour voir un calque de lumière sur un fond).
Puis : hf check, hf render, ffprobe, freezedetect (n=-60dB, d=0.5) et une planche d'une image par preset (mi-plan).

Usage : python3 tests/render/lot.py --style defaut --format 16:9 [--dur 3] [--out DIR] [--nom lot] id[/sous] ...
Sorties dans DIR (défaut $TMPDIR/lot) : <nom>/ (projet HyperFrames), <nom>.mp4, <nom>-planche.png, <nom>-freeze.txt.
Rendu et ffmpeg : hors sandbox (navigateur headless, écritures).
"""
import argparse, os, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LIB = ROOT / "library"

a = argparse.ArgumentParser()
a.add_argument("--style", default="defaut")
a.add_argument("--format", default="16:9", choices=["16:9", "9:16"])
a.add_argument("--dur", type=float, default=3)
a.add_argument("--fond", default="fond-uni")
a.add_argument("--out", default=os.path.join(os.environ.get("TMPDIR", "/tmp"), "lot"))
a.add_argument("--nom", default=None)
a.add_argument("--fps", type=int, default=30)
a.add_argument("presets", nargs="+")
o = a.parse_args()
v = o.format == "9:16"
nom = o.nom or f"lot-{o.style}-{'9x16' if v else '16x9'}"
out = pathlib.Path(o.out); proj = out / nom
run = lambda *c, **k: subprocess.run(c, check=True, **k)

node = shutil.which("node") or "/opt/homebrew/bin/node"
run(node, str(ROOT / "scripts/library.mjs"), stdout=subprocess.DEVNULL)

# ── Composition : le modèle tel quel, seul le contenu de #main change (et la taille en 9:16, comme le dit le modèle)
html = (LIB / "composition.template.html").read_text(encoding="utf-8")
total = o.dur * len(o.presets)
clips = [f'  <div class="clip scene" style="z-index:0" data-start="0" data-duration="{total:g}" data-track-index="0" data-track-kind="graphics">'
         f'<div class="ref" data-preset="{o.fond}"></div></div>']
for i, spec in enumerate(o.presets):
    pid, _, sous = spec.partition("/")
    at = i * o.dur
    if sous:
        clips.append(f'  <div class="clip scene" style="z-index:1" data-start="{at:g}" data-duration="{o.dur:g}" data-track-index="1" data-track-kind="graphics">'
                     f'<div class="ref" data-preset="{sous}"></div></div>')
    clips.append(f'  <div class="clip scene" style="z-index:2" data-start="{at:g}" data-duration="{o.dur:g}" data-track-index="2" data-track-kind="graphics">'
                 f'<div class="ref" data-preset="{pid}"></div></div>')
W, H = (1080, 1920) if v else (1920, 1080)
main = (f'<div id="main" data-composition-id="main" data-width="{W}" data-height="{H}" data-start="0" data-duration="{total:g}">\n'
        + "\n".join(clips) + "\n</div>")
html, n = re.subn(r'<div id="main".*?\n</div>', lambda m: main, html, count=1, flags=re.S)
assert n == 1, "bloc #main introuvable dans le modèle"
if v:
    html = html.replace('content="width=1920, height=1080"', 'content="width=1080, height=1920"')
    html = html.replace("width:1920px;height:1080px", "width:1080px;height:1920px")
    html = html.replace(".ref{position:absolute;left:0;top:0;width:480px;height:270px", ".ref{position:absolute;left:0;top:0;width:270px;height:480px")
if "titre-test" in " ".join(o.presets):
    html = html.replace('<script src="assets/motion-lib.js"></script>', '<script src="assets/motion-lib.js"></script>\n<script src="assets/titre-provisoire.js"></script>')

if proj.exists():
    shutil.rmtree(proj)
(proj / "assets").mkdir(parents=True); (proj / "style").mkdir()
(proj / "index.html").write_text(html, encoding="utf-8")
for f in [LIB / "dist/motion-lib.js", LIB / "motion.css", ROOT / "tests/render/titre-provisoire.js"]:
    shutil.copy(f, proj / "assets")
for d in ["hdri", "models"]:
    if (LIB / "assets" / d).is_dir():
        shutil.copytree(LIB / "assets" / d, proj / "assets" / d)
if (LIB / "assets/logo.png").exists():   # logo du plugin : repli des presets « Logo & marque »
    shutil.copy(LIB / "assets/logo.png", proj / "assets")
if (ROOT / "styles" / o.style / "logos").is_dir():   # logos du style, comme style.py apply (style/logos/)
    shutil.copytree(ROOT / "styles" / o.style / "logos", proj / "style" / "logos")
for kind in ["css", "js"]:
    (proj / "style" / f"style.{kind}").write_text(
        subprocess.run([sys.executable, str(ROOT / "scripts/style.py"), kind, o.style], check=True, capture_output=True, text=True).stdout, encoding="utf-8")

# ── Rendu et contrôles
hf = str(ROOT / "scripts/hf")
run(hf, "check", cwd=proj)
mp4 = out / f"{nom}.mp4"
run(hf, "render", "--output", str(mp4), "--fps", str(o.fps), cwd=proj)
probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height,r_frame_rate,nb_frames:format=duration",
                        "-of", "compact", str(mp4)], capture_output=True, text=True).stdout.strip()
print(probe)
fz = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp4), "-vf", "freezedetect=n=-60dB:d=0.5", "-map", "0:v", "-f", "null", "-"],
                    capture_output=True, text=True).stderr
lines = [l.split("] ", 1)[-1] for l in fz.splitlines() if "freeze_" in l]
(out / f"{nom}-freeze.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("freezedetect :", "aucun freeze" if not lines else "\n  " + "\n  ".join(lines))
frames = [round((i + .5) * o.dur * o.fps) for i in range(len(o.presets))]
cols = 4 if not v else 7
rows = -(-len(frames) // cols)
sel = "+".join(f"eq(n\\,{f})" for f in frames)
tw = 480 if not v else 270
run("ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-vf", f"select='{sel}',scale={tw}:-1,tile={cols}x{rows}:padding=4:color=gray",
    "-frames:v", "1", "-fps_mode", "vfr", str(out / f"{nom}-planche.png"))
print("planche :", out / f"{nom}-planche.png", "(ordre :", ", ".join(o.presets) + ")")
