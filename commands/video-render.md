---
description: Rendre la composition HyperFrames du projet par profil (plan, brouillon, final, master, overlay, 4k, gif, batch), vérifié et chronométré
argument-hint: <plan --start s --end s|brouillon|final|master|overlay|alpha-mov|4k|gif|batch lignes.json> [--net] [--docker] [--gpu]
---
Charge `render-export` (et sa référence `references/hyperframes-rendu.md`).
1. Projet courant (`projet.py current`), dossier `3-montage/`. Sans profil : `brouillon` si aucun rendu n'est encore passé par `/video-qa`, sinon demande `plan` ou `final`.
2. Avant un rendu `final`, `master`, `4k` ou `batch` : `${CLAUDE_PLUGIN_ROOT}/scripts/run perf_lint.py` (corrige les ERREUR) et `${CLAUDE_PLUGIN_ROOT}/scripts/hf check --json` sans erreur.
3. `${CLAUDE_PLUGIN_ROOT}/scripts/run rendu.py $ARGUMENTS` (hors sandbox si ffmpeg ou Chrome échoue avec « Operation not permitted »). Un rendu à la fois.
4. Rapporte le tableau PASS/ÉCHEC, le temps de rendu et la vitesse (s de film par s de rendu), et la ligne `compile · setup · capture · encode`. Lent : propose la piste de la référence §2 qui correspond à l'étape la plus longue. Raté : référence §6, première erreur exacte.
5. `batch` : lis `manifest.json` ; fini = aucune ligne en échec et chaque fichier non vide.
6. Suite : `brouillon` ou `plan` → `/video-qa` ; `final` → `/video-review` puis `/video-export`.
