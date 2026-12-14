---
name: elevenlabs
description: Voix off, musique, bruitages, transcription, isolation de voix et doublage via le connecteur officiel ElevenLabs (connexion par compte). Point d'entrée des skills elevenlabs-*.
---

# ElevenLabs

> Connecteur : celui du plugin OU celui du compte claude.ai (« Openrouter MCP », « ElevenLabs », « Heygen MCP ») : chercher ses outils par nom avant de conclure qu'il manque. Une connexion `/mcp` ne s'applique qu'aux sessions ouvertes après.

Connecteur officiel distant `https://api.elevenlabs.io/v1/mcp`, déclaré par le plugin. Première fois : `/mcp` → elevenlabs → Authenticate. Aucune clé à coller.
Skills officiels inclus : `elevenlabs-text-to-speech`, `-speech-to-text`, `-music`, `-sound-effects`, `-voice-changer`, `-voice-isolator`, `-dubbing`.

Dans la stack :
- Voix off = horloge du montage : générer, puis `captions.py` (ou speech-to-text ElevenLabs) → mots horodatés → durées des scènes HyperFrames.
- voice_id préféré lu dans `~/.video-toolbox/MEMORY.md`.
- Musique sous voix à −14 LUFS intégré final ; ducking dans le mix final (`ffmpeg` sidechaincompress).
- Appels facturés en crédits ElevenLabs : annoncer et confirmer avant les lots.
Code qui appelle l'API directement (rare) : clé dans le coffre via `/video-keys`.

## Style
Voix : `STYLE.son.voix_elevenlabs` du projet ; musique sous la voix à `volume_musique_db`, mixage final à `lufs`. Pas de voix dans le style → en proposer 3 (search_voices), l'utilisateur choisit, l'écrire dans le style.
