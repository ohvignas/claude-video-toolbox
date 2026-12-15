---
description: Mettre à jour toute la stack (plugin, HyperFrames, dépendances, classement des modèles)
---
1. `claude plugin update video-toolbox@video-toolbox` (dans Codex : `codex plugin marketplace upgrade video-toolbox`) (skills officiels synchronisés chaque semaine par le dépôt).
2. `bash ${CLAUDE_PLUGIN_ROOT}/scripts/setup.sh` (plugin HyperFrames officiel mis à jour, HyperFrames CLI @latest, dépendances Python, navigateur de rendu).
3. Skill `model-selection` étape 3 : rafraîchir le classement des modèles dans `~/.video-toolbox/models.md`.
4. Résume ce qui a changé (versions avant/après) en 5 lignes max. Si le plugin a été mis à jour, dire de redémarrer Claude Code.
