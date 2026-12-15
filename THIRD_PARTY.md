# Composants tiers

Skills copiés tels quels, licence d'origine dans chaque dossier (LICENSE.upstream). Mise à jour automatique chaque semaine (.github/workflows/sync-skills.yml) ou à la main : `bash scripts/sync_vendor.sh`.

- `skills/blender-animation` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-character-rigging` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-clothing` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-core` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-export-pipelines` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-lighting-lookdev` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-pbr-materials` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-rendering` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-scene-setup` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-simulation` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/blender-stylized-npr` ← EL4CTEO/blender-skills @ 6a3a46f (MIT)
- `skills/elevenlabs-dubbing` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/elevenlabs-music` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/elevenlabs-sound-effects` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/elevenlabs-speech-to-text` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/elevenlabs-text-to-speech` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/elevenlabs-voice-changer` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/elevenlabs-voice-isolator` ← elevenlabs/skills @ 19f67eb (MIT)
- `skills/eyes` ← moritzkremb/claude-eyes @ a540961 (MIT)
- `skills/gsap-core` ← greensock/gsap-skills @ aed9cfd (MIT)
- `skills/gsap-performance` ← greensock/gsap-skills @ aed9cfd (MIT)
- `skills/gsap-plugins` ← greensock/gsap-skills @ aed9cfd (MIT)
- `skills/gsap-timeline` ← greensock/gsap-skills @ aed9cfd (MIT)
- `skills/gsap-utils` ← greensock/gsap-skills @ aed9cfd (MIT)
- `skills/video-use` ← browser-use/video-use @ 43cfc56 (MIT)

Non copiés : mcp-for-blender (GPL-3.0, lancé via uvx chez l'utilisateur). Connecteurs ElevenLabs, HeyGen, OpenRouter, Higgsfield : serveurs distants officiels.

## Installé à côté (non copié)
- Plugin HyperFrames ← heygen-com/hyperframes (Apache-2.0), installé par `scripts/setup.sh` via `claude plugin install hyperframes@hyperframes`.

## Code repris dans la bibliothèque de presets
- `library/core.js` : pictogrammes Lucide 0.460.0 ← lucide-icons/lucide (ISC, https://lucide.dev/license)
- `library/assets/hdri/studio_small_09_1k.hdr` : HDRI studio_small_09 ← Poly Haven (CC0, https://polyhaven.com/a/studio_small_09)

## Méthode adaptée
- `skills/persona-review`, `agents/video-persona.md`, `agents/video-critic.md`, `agents/video-scorer.md` : boucle persona → test → critique → note /10 → correction, adaptée à la vidéo ← ohvignas/persona-loop @ 6a49ba4 (MIT, ILLITH SAS)
