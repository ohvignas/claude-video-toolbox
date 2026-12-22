---
description: Générer une vidéo sans tournage (avatar, B-roll IA, voix, musique) puis la monter
argument-hint: <sujet, script ou brief>
---
Charge `direction-premium`, `rush-gen` et `model-selection`. Sujet : $ARGUMENTS.
Projet : `${CLAUDE_PLUGIN_ROOT}/scripts/run projet.py current` ; s'il n'y en a pas pour cette vidéo, `projet.py new "<nom>" --format <16:9|9:16|1:1> --type generation --style <style>` (crée le dossier rangé + HyperFrames dans `3-montage/`). Copie les fichiers fournis dans `1-sources/`. Travaille dans ce dossier et tiens `PROJET.md` à jour.

**Style guide** (skill `style-guide`) : `style.py current`. Pas de style client → `defaut` (livré) ; propose `/video-style` si la vidéo est pour une marque ; puis `style.py apply <style>`. Tout ce qui se voit et s'entend suit `3-montage/style/`.
 Avec un `plans.json` validé : génère les plans marqués `a-generer` dans `2-generes/`, note leur chemin dans `fichier`, contrôle chaque clip en planche, puis monte. Sans plan : script validé, `/video-plan`, puis ici. Modèles, prix live et coût total montrés avant ; rien de payant sans « oui ». Ensuite `/video-render`, `/video-qa`, `/video-review`, `/video-export`.
