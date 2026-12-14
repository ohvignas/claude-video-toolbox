---
name: motion-qa
description: Vérifier une vidéo par la mesure du mouvement (freeze, graphe de mouvement, couture de boucle, déterminisme seek, taille du héros, loudness). Utiliser avant de déclarer une vidéo finie ou quand on suspecte des images figées, un saut de boucle, un son décalé.
---

# Motion QA — les stills mentent

Un modèle qui vérifie des stills validera un film figé. Mesurer :

1. **Freeze** : `ffmpeg -i film.mp4 -vf freezedetect=n=-60dB:d=0.5 -map 0:v:0 -f null -` — tout freeze non demandé = bug.
2. **Graphe de mouvement** : `${CLAUDE_PLUGIN_ROOT}/scripts/run motion_graph.py film.mp4` — chaque mouvement prévu doit faire une bosse ; écrit `motion.csv` + `motion.png`.
3. **Couture** : `${CLAUDE_PLUGIN_ROOT}/scripts/run seam_check.py film.mp4` — diff(N-1→0) ≤ diff médian d'un pas normal ×1.5.
4. **Contrôles HyperFrames** : `${CLAUDE_PLUGIN_ROOT}/scripts/hf check --json` (erreurs de rendu, contraste, `sweep_static` = vidéo figée) puis `${CLAUDE_PLUGIN_ROOT}/scripts/hf snapshot` et lire les PNG.
5. **Planche contact** toutes les 0.25 s : `ffmpeg -i film.mp4 -vf "fps=4,scale=480:-1,tile=6x6" -frames:v 1 contact.png` → regarder pose, espacement, contacts.
6. **Héros** : largeur en px par plan (masque couleur accent) ≥ minimum.
7. **Audio** (fichier FINAL, après AAC) : `ffmpeg -i out.mp4 -af ebur128=peak=true -f null -` → −14 LUFS, true peak ≤ −2 dBTP.

8. **Presets** : `${CLAUDE_PLUGIN_ROOT}/scripts/run style.py check-video film.mp4` utilise la palette complète du style (couleurs + tokens) ; vérifier que chaque `data-preset` monté est un id de `library/CATALOG.md` ou une adaptation déclarée dans `PROJET.md` (un ease signature déclaré n'est pas un écart).

Rapporter chaque check **avec son chiffre**, jamais « ça a l'air bon ». Horodatage via commande (`date`), jamais tapé par le modèle. Et rappeler à l'humain : appuie sur play toi-même.
