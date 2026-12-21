---
name: render-export
description: Rendre la vidéo (HyperFrames) puis l'exporter pour YouTube, X, Reels/TikTok/Shorts, GIF ou master, avec loudness conforme. Utiliser pour tout rendu final ou conversion de format.
---

# Rendu et export

## Rendu (HyperFrames)
Toujours `${CLAUDE_PLUGIN_ROOT}/scripts/run rendu.py <profil>` depuis le projet (choisit les flags, retire ceux que la CLI installée ne connaît pas, vérifie durée, taille et nombre d'images, range dans `3-montage/renders/`, journalise le temps de rendu dans `4-controle/rendus.jsonl`). Référence complète (flags, vitesse, formats, variables, erreurs, éditeur) : `references/hyperframes-rendu.md`.

| Besoin | Profil |
|---|---|
| Vérifier un plan | `plan --start 12 --end 15` (sinon `scripts/hf snapshot --range 12,15 --frames 8`) |
| Itérer | `brouillon` (draft, flou de mouvement coupé) |
| Livrer | `final` (delivery, keyframe toutes les 2 s) ; `--net` pour texte fin/UI (PNG + 4:4:4, master seulement) |
| Master montage | `master` (ProRes 422 HQ) |
| Incrustation | `overlay` (WebM alpha) ou `alpha-mov` (ProRes 4444) |
| Netteté 4K | `4k` (supersampling, ~4× plus lent) |
| N variantes | `batch lignes.json` (variables de composition, `manifest.json`) |
| GIF | `gif` |

Avant le premier rendu : `scripts/run perf_lint.py` (ce qui rendra lent ou instable) puis `scripts/hf check --json`. Un rendu à la fois. Rendu lent : lire la ligne `compile · setup · capture · encode` et la référence §2. Rendu raté : référence §6. Rendus cloud (`hf cloud render`, `hf lambda render`) : payants, prix montré, l'utilisateur choisit.

## Export plateformes
`bash ${CLAUDE_PLUGIN_ROOT}/scripts/export.sh out.mp4 x|youtube|vertical|gif|master [--sans-meta]` → encode puis mesure loudness et taille. `--sans-meta` retire les métadonnées (dont `hyperframes_renderer`/`hyperframes_version`) quand le client ne veut aucune trace d'outil.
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
