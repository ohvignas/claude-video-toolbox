---
description: Revue qualité par un client exigeant, image par image, notée /10, corrigée jusqu'à la note cible et au prix visé
argument-hint: <fichier.mp4> [--cible 8] [--prix 10000] [--iterations 3] [--sans-correction]
---
Charge le skill `persona-review` et suis ses règles (preuve, contexte neuf, budget). Arguments : $ARGUMENTS.

0. Vidéo : l'argument, sinon le .mp4 le plus récent de `5-exports/` du projet courant (`${CLAUDE_PLUGIN_ROOT}/scripts/run projet.py current`). Cible défaut 8, prix défaut 10000 €, itérations défaut 3 (max 5). Sortie : `4-controle/revue-persona/`. Annonce le plan en une ligne et continue.
1. Agent `video-persona` → `persona.md` (une fois ; réutilisé s'il existe pour ce projet et ce prix).
2. Pour N = 1… : dossier `iteration-N/`.
   a. Agent `video-critic` (contexte neuf) → `critique.md`. Il lit toutes les planches de `frames.py`.
   b. Agent `video-scorer` (contexte neuf) → `notes.md`.
   c. Cible atteinte sur chaque dimension et verdict prix OUI → étape 3.
   d. Sinon, sauf `--sans-correction` : écris `corrections.md` (constats bloquants puis majeurs puis mineurs, fichier HyperFrames et valeur à changer). Un agent constructeur, qui n'est ni le critique ni le noteur, corrige dans `3-montage/` (skills `hyperframes:hyperframes`, `motion-film`, `motion-presets`), rerend (`scripts/hf render --workers 1`, un rendu à la fois, puis `rm -rf $TMPDIR/hyperframes-extract-cache-*`), lance `/video-qa`, réexporte. Régénération payante : montrer modèles et prix, l'utilisateur choisit.
   e. `BLOQUÉ` si le même constat survit 3 itérations ou si aucune note ne monte en 2.
3. `synthese.md` : notes par itération, constats restants, statut honnête (`CIBLE ATTEINTE` prouvée, ou `CIBLE NON ATTEINTE` avec ce qui bloque). Mets `PROJET.md` à jour (version, notes, verdict). Ne jamais annoncer une note que le noteur n'a pas écrite.
