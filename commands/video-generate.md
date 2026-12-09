---
description: Générer une vidéo sans tournage (avatar, B-roll IA, voix, musique) puis la monter
argument-hint: <sujet, script ou brief>
---
Charge `rush-gen` et `model-selection`. Sujet : $ARGUMENTS.
Projet : `${CLAUDE_PLUGIN_ROOT}/scripts/run projet.py current` ; s'il n'y en a pas pour cette vidéo, `projet.py new "<nom>" --format <16:9|9:16|1:1> --type generation --style <style>` (crée le dossier rangé + HyperFrames dans `3-montage/`). Copie les fichiers fournis dans `1-sources/`. Travaille dans ce dossier et tiens `PROJET.md` à jour.

**Style guide** (skill `style-guide`) : `style.py current`. Pas de style → `style.py list`, demande lequel ou crée-le avec l'utilisateur (`/video-style`), puis `style.py apply <style>`. Ne commence pas le montage sans style. Tout ce qui se voit et s'entend suit `3-montage/style/`.
 Lis la mémoire utilisateur, écris le script et la shotlist, propose les modèles (prix live + classement) et le coût total, attends le choix de l'utilisateur, génère, contrôle, monte, puis /video-qa et /video-export.
