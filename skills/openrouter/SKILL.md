---
name: openrouter
description: Accès unifié à des centaines de modèles (texte, image, vidéo, voix, transcription) via OpenRouter - MCP officiel ou API. Utiliser pour générer B-roll vidéo (Veo, Sora, Seedance, Wan...), images, voix off, transcription, ou pour faire tourner Claude Code sur OpenRouter.
---

# OpenRouter

> Connecteur : celui du plugin OU celui du compte claude.ai (« Openrouter MCP », « ElevenLabs », « Heygen MCP ») : chercher ses outils par nom avant de conclure qu'il manque. Une connexion `/mcp` ne s'applique qu'aux sessions ouvertes après.

## Connecteur MCP (inclus dans le plugin)
Serveur distant officiel `https://mcp.openrouter.ai/mcp`. Première fois : `/mcp` → openrouter → se connecter (OAuth), ou `claude mcp login openrouter`.
Outils : `list-models`, `generate-video`, `get-video`, images, voix, transcription, crédits.

## API directe (scripts, lots)
Base `https://openrouter.ai/api/v1`, en-tête `Authorization: Bearer $OPENROUTER_API_KEY`.
| Besoin | Endpoint | Modèles |
|---|---|---|
| Texte | `POST /chat/completions` | `GET /models` |
| Image | `POST /images` | `GET /images/models` |
| Vidéo (asynchrone : soumettre, interroger, télécharger) | `POST /videos` | `GET /videos/models` |
| Voix | `POST /audio/speech` | `GET /audio/speech/models` |
| Transcription | `POST /audio/transcriptions` | |
Script : `${CLAUDE_PLUGIN_ROOT}/scripts/run model_picker.py video` liste modèles + prix (clé facultative, lue dans le coffre `/video-keys`). Ne jamais deviner un id de modèle : le lire dans la liste.


## Règles
Générations payantes : annoncer modèle + coût estimé et confirmer avant un lot. Plans générés → `rembg` / `real-esrgan` si besoin, puis montage HyperFrames. Garder les prompts dans `2-generes/log.jsonl` du projet.
