---
description: Décider la technique de chaque plan (filmé, 3D, détourage, relief, capture, 2D), vérifier le plan, le faire noter par un client exigeant, puis montrer storyboard et prix avant toute dépense
argument-hint: [consigne]
---
Charge `direction-premium` et `persona-review`. Consigne : $ARGUMENTS
Projet : `${CLAUDE_PLUGIN_ROOT}/scripts/run projet.py current` ; aucun → `/video-new`. Il faut un script validé et `3-montage/timing.json` ; sinon les faire d'abord.
1. `plans.py outils`, puis écris `3-montage/plans.json` : tu choisis seul chaque technique. `plans.py verifier 3-montage/plans.json --budget <budget de la mémoire>` jusqu'à « OK ».
2. Storyboard dans `3-montage/storyboard/` : une image par plan, `img/p<id>.jpg`, au niveau premium (vraie lumière, personnage dans le décor, relief), faite sans dépense ou après accord sur son prix. Jamais une diapositive, jamais un plan seulement décrit.
3. Agent `video-persona` (si `persona.md` manque), puis agent neuf `video-scorer` : section « Revue du storyboard ». Sous 8 : corrige le plan, 2 tours au plus.
4. `storyboard.py 3-montage "<titre>" --note <note> --budget <budget>` : une seule page, la planche de tous les visuels, puis chaque scène avec son explication dessous. Montre cette page seule : un seul lien, pas de deuxième page ni de canvas. Donne le prix total (modèle × nombre de plans, `model-selection`). Attends un « oui ». Note `storyboard: validé le <date>` dans `PROJET.md`, puis `/video-generate`.
