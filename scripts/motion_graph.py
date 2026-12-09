#!/usr/bin/env python3
"""Graphe de mouvement + détection de zones figées.

Mesure, pour chaque image, la part des pixels qui changent vraiment (écart > 6 niveaux sur 255)
par rapport à l'image précédente. Contrairement à une moyenne sur toute l'image, un petit objet
qui bouge (une balle de 90 px dans du 1080p) est bien compté.

  motion_graph.py film.mp4 [--min-share 0.0002] [--min-hold 0.5]
Sorties (4-controle/ du projet) : <film>_motion.csv, <film>_motion.png, et la liste des zones figées (début-fin en s).
"""
import argparse, csv, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projet import outdir
import imageio.v3 as iio, numpy as np

ap = argparse.ArgumentParser(); ap.add_argument("video")
ap.add_argument("--min-share", type=float, default=0.0002, help="part de pixels changés sous laquelle l'image est figée")
ap.add_argument("--min-mad", type=float, default=0.001, help="écart moyen (0-1) sous lequel l'image est figée, même seuil que ffmpeg freezedetect (-60 dB)")
ap.add_argument("--min-hold", type=float, default=0.5, help="durée minimale (s) d'une zone figée signalée")
ap.add_argument("--out", default=None, help="dossier de sortie (défaut : 4-controle du projet)")
a = ap.parse_args()
OUT = a.out or str(outdir("4-controle", a.video)); base = os.path.join(OUT, os.path.splitext(os.path.basename(a.video))[0])
fps = float(iio.immeta(a.video).get("fps", 30) or 30)
prev, rows = None, []
for i, f in enumerate(iio.imiter(a.video)):
    g = f[..., :3].astype(np.int16).mean(axis=2)
    d = None if prev is None else np.abs(g - prev)
    share = 0.0 if d is None else float((d > 6).mean())
    mad = 0.0 if d is None else float(d.mean() / 255)
    rows.append((i, round(i / fps, 3), share, round(mad, 6)))
    prev = g
holds, start = [], None
# Figée = presque aucun pixel ne bouge OU écart moyen sous le seuil de freezedetect (une lueur lente ne compte pas)
for i, t, share, mad in rows[1:] + [(len(rows), len(rows) / fps, 1.0, 1.0)]:
    if share < a.min_share or mad < a.min_mad:
        start = t if start is None else start
    else:
        if start is not None and t - start >= a.min_hold: holds.append((start, t))
        start = None
with open(base + "_motion.csv", "w", newline="") as fh:
    csv.writer(fh).writerows([("frame", "t", "part_pixels_changes", "ecart_moyen"), *rows])
try:
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    plt.figure(figsize=(14, 3)); plt.plot([r[1] for r in rows], [r[2] for r in rows])
    for s, e in holds: plt.axvspan(s, e, color="r", alpha=.15)
    plt.yscale("symlog", linthresh=1e-4); plt.xlabel("s"); plt.ylabel("part de pixels changés"); plt.tight_layout(); plt.savefig(base + "_motion.png")
except ImportError:
    pass
print(f"images={len(rows)} fps={fps:g} mouvement_median={np.median([r[2] for r in rows[1:]]):.4f}")
print("zones_figees=" + (", ".join(f"{s:.2f}-{e:.2f}s ({e - s:.2f}s)" for s, e in holds) or "aucune"))
