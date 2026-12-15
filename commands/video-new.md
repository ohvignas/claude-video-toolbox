---
description: Créer une vidéo ou un motion design avec HyperFrames (brief chiffré, horloge, rendu, QA)
argument-hint: <idée>
---
Charge `video-toolbox`, `hyperframes:hyperframes`, `motion-film` et `motion-presets`. Idée : $ARGUMENTS
Projet : `${CLAUDE_PLUGIN_ROOT}/scripts/run projet.py current` ; s'il n'y en a pas pour cette vidéo, `projet.py new "<nom>" --format <16:9|9:16|1:1> --type creation --style <style>` (crée le dossier rangé + HyperFrames dans `3-montage/`). Copie les fichiers fournis dans `1-sources/`. Travaille dans ce dossier et tiens `PROJET.md` à jour.

**Style guide** (skill `style-guide`) : `style.py current`. Pas de style client → `defaut` (livré) ; propose `/video-style` si la vidéo est pour une marque ; puis `style.py apply <style>`. Tout ce qui se voit et s'entend suit `3-montage/style/`.
**Vidéo de référence** : si l'utilisateur donne un lien ou un fichier d'exemple (ou en a un), lance d'abord `/video-inspire` dessus et construis le brief à partir de son analyse (`1-sources/references/*/inspiration.md`) ; sinon demande-lui s'il en a une (une seule question). Lis la mémoire utilisateur (charte, formats). Pose au plus 3 questions si durée/format/musique manquent, sinon défauts de la mémoire (ou 1920x1080, 30 fps). Écris le brief (10 cailloux) et l'horloge ; le tableau des plans a une colonne « preset » : pour chaque moment, 2 ou 3 ids de `library/CATALOG.md` proposés (skill `motion-presets`), l'utilisateur choisit. Puis édite le projet HyperFrames de `3-montage/`, snapshot + un tour de correction, check, rendu draft, /video-qa, puis rendu delivery.
