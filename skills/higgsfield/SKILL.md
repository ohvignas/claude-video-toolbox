---
name: higgsfield
description: Plans vidéo et images cinéma IA (Soul, Seedance, Kling, Wan, MiniMax, motion transfer...) via le connecteur officiel Higgsfield, pour les utilisateurs qui ont une offre Higgsfield payante.
---

# Higgsfield (si l'utilisateur a un compte)

Connecteur officiel distant `https://mcp.higgsfield.ai/mcp`, déclaré par le plugin. Première fois : `/mcp` → higgsfield → Authenticate (offre payante requise). Aucune clé à coller.
Pas de compte Higgsfield → utiliser OpenRouter (`openrouter`), même catégorie de modèles.

Avant chaque génération : skill `model-selection` (prix, classement, budget mémoire), choix de l'utilisateur.
Catalogue : https://docs.higgsfield.ai/docs/models.md. Ne jamais deviner un id de modèle.

Lot en script (option) : `${CLAUDE_PLUGIN_ROOT}/scripts/run higgsfield_gen.py <modèle> --prompt "..." [--image ref.png] (sortie : `2-generes/` du projet)/` — SDK officiel `higgsfield-client`, clé `HF_KEY` lue dans le coffre (`/video-keys`).
