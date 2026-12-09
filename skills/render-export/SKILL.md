---
name: render-export
description: Rendre la vidéo (HyperFrames) puis l'exporter pour YouTube, X, Reels/TikTok/Shorts, GIF ou master, avec loudness conforme. Utiliser pour tout rendu final ou conversion de format.
---

# Rendu et export

## Rendu (HyperFrames)
- Itération : `${CLAUDE_PLUGIN_ROOT}/scripts/hf render --quality draft -o out.mp4` (lanceur du plugin HyperFrames officiel ; jamais `npx hyperframes` dans le projet)
- Final : `${CLAUDE_PLUGIN_ROOT}/scripts/hf render --quality delivery -o out.mp4`
- Vérifier : fichier non vide, `ffprobe` donne la durée et la taille attendues, regarder des images décodées.

## Export plateformes
`bash ${CLAUDE_PLUGIN_ROOT}/scripts/export.sh out.mp4 x|youtube|vertical|gif|master` → encode puis mesure loudness et taille.
| Cible | Réglages |
|---|---|
| X | H.264 High, yuv420p, ≤ 60 fps, AAC 192k, faststart |
| YouTube | H.264 CRF 16, AAC 320k |
| Reels / TikTok / Shorts | 1080×1920 (mieux : composer en 9:16 dans HyperFrames plutôt que recadrer) |
| GIF (X : ≤ 15 Mo, ≤ 350 images) | palette générée, 25 fps, 960 px |
| Master | ProRes 422 HQ |

## Audio
−14 LUFS intégré, crête vraie ≤ −2 dBTP, mesuré **après** encodage AAC :
`ffmpeg -i in.mp4 -af loudnorm=I=-14:TP=-2:LRA=11 -c:v copy -c:a aac -b:a 192k out.mp4`

## Boucles
Rendre les images 0 à N-1, jamais N (sinon image doublée = saccade).
