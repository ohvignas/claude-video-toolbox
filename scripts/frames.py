#!/usr/bin/env python3
"""Revue image par image : chaque image de la vidéo sur une planche numérotée.

Toutes les images sont décodées (aucune sautée), réduites et posées sur des planches
avec leur numéro et leur timecode. Les sauts brusques (flash, image parasite, coupe sale)
sont repérés par mesure et listés à part, avec l'image en pleine résolution.

  frames.py film.mp4 [--per-sheet 48] [--cols 8] [--tile 240] [--key-every 2] [--out dossier]
Sorties (défaut : 4-controle/revue-<film>/ du projet) :
  sheets/planche_001.jpg …   toutes les images, numéro + timecode sur chacune
  keys/key_0000.png …        une image pleine résolution toutes les --key-every s
  spikes/frame_00030.png …   coupes (1 image) et flashs (2 images) en pleine résolution ;
                             les sauts de 3+ images sont listés comme transitions
  frames.json                index : planches (première/dernière image), clés, pics
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imageio.v3 as iio, numpy as np
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser(); ap.add_argument("video")
ap.add_argument("--per-sheet", type=int, default=48, help="images par planche")
ap.add_argument("--cols", type=int, default=8, help="colonnes par planche")
ap.add_argument("--tile", type=int, default=240, help="largeur d'une vignette en px (côté long)")
ap.add_argument("--key-every", type=float, default=2.0, help="une image pleine résolution toutes les N s")
ap.add_argument("--spike", type=float, default=6.0, help="pic = écart > N × écart médian (et > 4 %% des pixels)")
ap.add_argument("--out", default=None)
a = ap.parse_args()

if a.out:
    OUT = a.out
else:
    from projet import outdir
    OUT = os.path.join(str(outdir("4-controle", a.video)), "revue-" + os.path.splitext(os.path.basename(a.video))[0])
for sub in ("sheets", "keys", "spikes"):
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)

fps = float(iio.immeta(a.video).get("fps", 30) or 30)
try:
    FONT = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 13)
except OSError:
    FONT = ImageFont.load_default()


def tc(i):
    s = i / fps
    return f"{int(s // 60):02d}:{s % 60:05.2f}"


sheets, keys, diffs, batch, prev = [], [], [], [], None
next_key = 0.0


def flush():
    if not batch: return
    tw, th = batch[0][1].size; rows = -(-len(batch) // a.cols); lab = 18
    sheet = Image.new("RGB", (a.cols * tw, rows * (th + lab)), (20, 20, 20)); d = ImageDraw.Draw(sheet)
    for k, (i, im) in enumerate(batch):
        x, y = (k % a.cols) * tw, (k // a.cols) * (th + lab)
        sheet.paste(im, (x, y + lab)); d.text((x + 4, y + 2), f"#{i}  {tc(i)}", fill=(255, 220, 0), font=FONT)
    name = f"sheets/planche_{len(sheets) + 1:03d}.jpg"; sheet.save(os.path.join(OUT, name), quality=85)
    sheets.append({"file": name, "first": batch[0][0], "last": batch[-1][0], "t0": tc(batch[0][0]), "t1": tc(batch[-1][0])})
    batch.clear()


n = 0
for i, f in enumerate(iio.imiter(a.video)):
    rgb = f[..., :3]; n = i + 1
    g = rgb.astype(np.int16).mean(axis=2)
    share = 0.0 if prev is None else float((np.abs(g - prev) > 24).mean())
    diffs.append(share); prev = g
    im = Image.fromarray(rgb)
    if i / fps + 1e-6 >= next_key:
        name = f"keys/key_{i:05d}.png"; im.save(os.path.join(OUT, name)); keys.append({"file": name, "frame": i, "t": tc(i)})
        next_key += a.key_every
    if share > 0.04 and i > 0:   # candidat pic : pleine résolution, triée à la fin
        im.save(os.path.join(OUT, f"spikes/frame_{i:05d}.png"))
    th = im.copy(); th.thumbnail((a.tile, a.tile)); batch.append((i, th))
    if len(batch) == a.per_sheet: flush()
flush()

med = float(np.median(diffs[1:])) if n > 1 else 0.0
thr = max(0.04, a.spike * max(med, 1e-4))
hot = [i for i in range(1, n) if diffs[i] > thr]
# Regroupe les images chaudes consécutives : 1 image = coupe, 2 = flash (aller-retour), 3+ = transition
runs, cur = [], []
for i in hot:
    if cur and i != cur[-1] + 1: runs.append(cur); cur = []
    cur.append(i)
if cur: runs.append(cur)
spikes, transitions = [], []
for r in runs:
    kind = {1: "coupe", 2: "flash"}.get(len(r), "transition")
    if kind == "transition":
        transitions.append({"de": r[0], "a": r[-1], "t0": tc(r[0]), "t1": tc(r[-1]), "images": len(r)})
    else:
        for i in r: spikes.append({"frame": i, "t": tc(i), "type": kind, "part_pixels": round(diffs[i], 4)})
keep = {f"frame_{s['frame']:05d}.png" for s in spikes}
for fn in os.listdir(os.path.join(OUT, "spikes")):
    if fn not in keep and not fn.startswith("._"): os.remove(os.path.join(OUT, "spikes", fn))
for s in spikes: s["file"] = f"spikes/frame_{s['frame']:05d}.png"

json.dump({"video": os.path.abspath(a.video), "fps": fps, "frames": n, "duree_s": round(n / fps, 3),
           "ecart_median": round(med, 5), "sheets": sheets, "keyframes": keys, "spikes": spikes, "transitions": transitions},
          open(os.path.join(OUT, "frames.json"), "w"), indent=1, ensure_ascii=False)
print(f"images={n} planches={len(sheets)} cles={len(keys)} coupes/flash={len(spikes)} transitions={len(transitions)} -> {OUT}")
for s in spikes[:40]: print(f"  {s['type']} #{s['frame']} {s['t']} part={s['part_pixels']}")
for t in transitions[:40]: print(f"  transition #{t['de']}-#{t['a']} {t['t0']}-{t['t1']}")
