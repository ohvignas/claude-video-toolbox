---
name: auto-editor
description: Couper automatiquement blancs et silences d'une vidéo. Utiliser pour dérusher vite.
---

# auto-editor

`pip install auto-editor` (Unlicense)
- `auto-editor in.mp4 --margin 0.15s -o out.mp4` (seuil audio par défaut)
- Seuil : `--edit audio:threshold=4%` ; mouvement : `--edit motion:threshold=2%`
- Accélérer au lieu de couper : `--silent-speed 4 --video-speed 1`
- Vérifier : `auto-editor in.mp4 --preview`
Toujours garder ≥ 0.1 s de marge pour ne pas tronquer les attaques de mots.
