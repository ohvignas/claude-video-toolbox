---
description: Créer une vidéo ou un motion design avec HyperFrames (brief chiffré, horloge, rendu, QA)
argument-hint: <idée>
---
Charge `video-toolbox`, `hyperframes:hyperframes` et `motion-film`. Idée : $ARGUMENTS
Projet : `${CLAUDE_PLUGIN_ROOT}/scripts/run projet.py current` ; s'il n'y en a pas pour cette vidéo, `projet.py new "<nom>" --format <16:9|9:16|1:1> --type creation --style <style>` (crée le dossier rangé + HyperFrames dans `3-montage/`). Copie les fichiers fournis dans `1-sources/`. Travaille dans ce dossier et tiens `PROJET.md` à jour.

**Style guide** (skill `style-guide`) : `style.py current`. Pas de style → `style.py list`, demande lequel ou crée-le avec l'utilisateur (`/video-style`), puis `style.py apply <style>`. Ne commence pas le montage sans style. Tout ce qui se voit et s'entend suit `3-montage/style/`.
Lis la mémoire utilisateur (charte, formats). Pose au plus 3 questions si durée/format/musique manquent, sinon défauts de la mémoire (ou 1920x1080, 30 fps). Écris le brief (10 cailloux) et l'horloge, édite le projet HyperFrames de `3-montage/`, snapshot + un tour de correction, check, rendu draft, /video-qa, puis rendu delivery.
