---
name: motion-qa
description: Vérifier une vidéo par la mesure du mouvement (freeze, graphe de mouvement, couture de boucle, déterminisme seek, taille du héros, loudness). Utiliser avant de déclarer une vidéo finie ou quand on suspecte des images figées, un saut de boucle, un son décalé.
---

# Motion QA — les stills mentent

Un modèle qui vérifie des stills validera un film figé. Mesurer :

1. **Freeze** : `ffmpeg -i film.mp4 -vf freezedetect=n=-60dB:d=0.5 -map 0:v:0 -f null -` — tout freeze non demandé = bug.
2. **Graphe de mouvement** : `${CLAUDE_PLUGIN_ROOT}/scripts/run motion_graph.py film.mp4` — chaque mouvement prévu doit faire une bosse ; écrit `motion.csv` + `motion.png`.
3. **Couture** : `${CLAUDE_PLUGIN_ROOT}/scripts/run seam_check.py film.mp4` — diff(N-1→0) ≤ diff médian d'un pas normal ×1.5.
4. **Contrôles HyperFrames** : `${CLAUDE_PLUGIN_ROOT}/scripts/run perf_lint.py` (rendu lent ou instable : flous, backdrop-filter, images trop grandes, horloge, `repeat: -1`, `data-no-timeline`), puis `${CLAUDE_PLUGIN_ROOT}/scripts/hf check --json` (erreurs de rendu, contraste, `sweep_static` = vidéo figée ; en 9:16 ajouter `--safe-zone reels|tiktok|shorts`, texte hors des boutons des réseaux ; `--at-transitions` aux coutures) puis `${CLAUDE_PLUGIN_ROOT}/scripts/hf snapshot --review` et lire les PNG. Avant/après une correction : `hf compare v1/ v2/ --at <s> --labels avant,après --out compare.png`.
5. **Planche contact** toutes les 0.25 s : `ffmpeg -i film.mp4 -vf "fps=4,scale=480:-1,tile=6x6" -frames:v 1 contact.png` → regarder pose, espacement, contacts.
6. **Héros** : largeur en px par plan (masque couleur accent) ≥ minimum.
7. **Audio** (fichier FINAL, après AAC) : `ffmpeg -i out.mp4 -af ebur128=peak=true -f null -` → −14 LUFS, true peak ≤ −2 dBTP.

8. **Presets** : `${CLAUDE_PLUGIN_ROOT}/scripts/run style.py check-video film.mp4` utilise la palette complète du style (couleurs + tokens) ; vérifier que chaque `data-preset` monté est un id de `library/CATALOG.md` ou une adaptation déclarée dans `PROJET.md` (un ease signature déclaré n'est pas un écart).
9. **Cadence** : `ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate,avg_frame_rate -of csv=p=0 <fichier>` sur chaque rush et plan IA monté, et sur le film. Cadence non multiple (24 i/s dans 30 ou 60) = images doublées irrégulières, donc saccade : choisir la cadence du projet d'après la source principale, ou convertir avant montage (`-vf minterpolate=fps=30`, à vérifier à l'œil). `r_frame_rate` ≠ `avg_frame_rate` = cadence variable (téléphone, capture d'écran) : convertir en cadence fixe (`-vf fps=30`).

10. **Rendu vérifié** : `4-controle/rendus.jsonl` (écrit par `rendu.py`) : nombre d'images = durée × fps ± 1 (une bonne durée ne prouve pas que toutes les images sont là). WebM d'incrustation : `ALPHA_MODE=1` (un `yuv420p` ne prouve rien).
11. **Déterminisme** (livraison client, rendu sur une autre machine, vidéo avec aléatoire) : rendre deux fois le même plan (`rendu.py plan --start a --end b`, puis `-- --workers 1`) et `ffmpeg -i a.mp4 -i b.mp4 -lavfi ssim -f null -` → SSIM All ≥ 0,999. En dessous : `Math.random`, horloge ou état accumulé ; rendre en `--docker` pour figer Chrome et polices.

12. **Rythme** : `${CLAUDE_PLUGIN_ROOT}/scripts/run tempo.py brouillon.mp4 --queue 1.2` : creux (≥ 0,9 s calmes) et fenêtres à regarder, muettes, à côté du passage le plus actif. Une tenue gardée exprès (lecture, souffle) n'est pas un défaut ; une tenue sans rien à lire l'est (`motion-film/references/gout.md`).
13. **Fichier livré** : `${CLAUDE_PLUGIN_ROOT}/scripts/run fichier_check.py film.mp4 --fps 30 --taille 1920x1080 --secondes 30 --web` : horodatage régulier, images = durée × fps, audio calé sur la 1ʳᵉ image, spécification web, **image éclair** (une image isolée très différente de ses voisines, dans le cadre ou dans une zone ; à regarder).
14. **Son** : `${CLAUDE_PLUGIN_ROOT}/scripts/run sons.py mesure film.mp4` : loudness −19 à −14 LUFS, crête ≤ −1 dBTP, ouverture calme, fin plus basse que la moyenne (musique seule). Règles : skill `sound-design`.

Rapporter chaque check **avec son chiffre**, jamais « ça a l'air bon ». Horodatage via commande (`date`), jamais tapé par le modèle. Et rappeler à l'humain : appuie sur play toi-même.
