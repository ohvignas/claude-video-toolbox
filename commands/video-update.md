---
description: Mettre à jour toute la stack (plugin, HyperFrames, dépendances, classement des modèles)
---
0. Normalement inutile : la mise à jour se fait seule au démarrage, au plus une fois par 24 h (`scripts/maj_auto.sh`, journal `~/.video-toolbox/maj.log`, versions dans `maj.json`). Cette commande force tout de suite : `bash ${CLAUDE_PLUGIN_ROOT}/scripts/maj_auto.sh --force` (hors sandbox : réseau et dossiers de Claude Code), puis étapes 3 à 5.
1. `claude plugin update video-toolbox@video-toolbox` (dans Codex : `codex plugin marketplace upgrade video-toolbox`) (skills officiels synchronisés chaque semaine par le dépôt).
2. `bash ${CLAUDE_PLUGIN_ROOT}/scripts/setup.sh` (plugin HyperFrames officiel mis à jour, HyperFrames CLI @latest, dépendances Python, navigateur de rendu).
3. `${CLAUDE_PLUGIN_ROOT}/scripts/hf doctor --json` : rapporter `renderReady` (pas seulement `ok`), polices et espace libre (2 Go minimum pour le cache). `${CLAUDE_PLUGIN_ROOT}/scripts/hf clean --dry-run` puis, si des restes de rendus interrompus prennent de la place, `hf clean`. Supprimer le cache d'aide `~/.video-toolbox/cache/hf-render-help-*.txt` (relu par `rendu.py` à la nouvelle version).
4. Skill `model-selection` étape 3 : rafraîchir le classement des modèles dans `~/.video-toolbox/models.md`.
5. Résume ce qui a changé (versions avant/après) en 5 lignes max. Si le plugin a été mis à jour, dire de redémarrer Claude Code.
