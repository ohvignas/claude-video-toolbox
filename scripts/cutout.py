#!/usr/bin/env python3
"""Détourage par lot (rembg) : dossier d'images -> PNG alpha."""
import sys, pathlib
from rembg import remove, new_session
src, dst = map(pathlib.Path, sys.argv[1:3]); dst.mkdir(parents=True, exist_ok=True)
sess = new_session(sys.argv[3] if len(sys.argv) > 3 else "u2net")
files = sorted(p for p in src.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"})
for p in files:
    (dst / (p.stem + ".png")).write_bytes(remove(p.read_bytes(), session=sess))
print(f"{len(files)} images -> {dst}")
