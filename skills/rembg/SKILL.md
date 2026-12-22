---
name: rembg
description: Détourer un sujet (fond transparent) sur images ou frames vidéo.
---

# rembg

Image à générer : la demander directement sur fond transparent (`direction-premium/references/personnages-calques.md`). rembg sert aux images et vidéos existantes.

`pip install "rembg[cpu]"` (MIT ; `[gpu]` si CUDA)
- Image : `rembg i in.png out.png` ; dossier : `rembg p in/ out/`
- Script : `${CLAUDE_PLUGIN_ROOT}/scripts/run cutout.py frames/ alpha/ [u2net|isnet-general-use|birefnet-general]`
- Vidéo : extraire frames → détourer → `ffmpeg -framerate 30 -i alpha/%05d.png -c:v prores_ks -profile:v 4 -pix_fmt yuva444p10le out.mov`.
