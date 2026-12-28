# Composants tiers

Skills copiés tels quels, licence d'origine dans chaque dossier (LICENSE.upstream). Mise à jour automatique chaque semaine (.github/workflows/sync-skills.yml) ou à la main : `bash scripts/sync_vendor.sh`.

- `skills/elevenlabs-dubbing` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/elevenlabs-music` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/elevenlabs-sound-effects` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/elevenlabs-speech-to-text` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/elevenlabs-text-to-speech` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/elevenlabs-voice-changer` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/elevenlabs-voice-isolator` ← elevenlabs/skills @ 0b96c47 — MIT
- `skills/gsap-core` ← greensock/gsap-skills @ aed9cfd — MIT
- `skills/gsap-timeline` ← greensock/gsap-skills @ aed9cfd — MIT
- `skills/gsap-plugins` ← greensock/gsap-skills @ aed9cfd — MIT
- `skills/gsap-utils` ← greensock/gsap-skills @ aed9cfd — MIT
- `skills/gsap-performance` ← greensock/gsap-skills @ aed9cfd — MIT
- `skills/blender-core` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-animation` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-character-rigging` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-clothing` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-export-pipelines` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-lighting-lookdev` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-pbr-materials` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-rendering` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-scene-setup` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-simulation` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/blender-stylized-npr` ← EL4CTEO/blender-skills @ d26a132 — MIT
- `skills/eyes` ← moritzkremb/claude-eyes @ a540961 — MIT
- `skills/video-use` ← browser-use/video-use @ 43cfc56 — MIT

Non copiés : mcp-for-blender (GPL-3.0, lancé via uvx chez l'utilisateur). Connecteurs ElevenLabs, HeyGen, OpenRouter, Higgsfield : serveurs distants officiels.

## Installé à côté (non copié)
- Plugin HyperFrames ← heygen-com/hyperframes (Apache-2.0), installé par `scripts/setup.sh` via `claude plugin install hyperframes@hyperframes`.

## Code repris dans la bibliothèque de presets
- `library/core.js` : pictogrammes Lucide 0.460.0 ← lucide-icons/lucide (ISC, https://lucide.dev/license)
- `library/assets/hdri/studio_small_09_1k.hdr` : HDRI studio_small_09 ← Poly Haven (CC0, https://polyhaven.com/a/studio_small_09)

## Connaissances adaptées (traduites et recalées sur HyperFrames, pas de code copié)
- `skills/motion-film/references/{gout,grammaire-film,formats-courts}.md`, `skills/style-guide/references/mondes-graphiques.md`, `skills/sound-design/SKILL.md` ← Leonxlnx/cinetic @ 07e41b2 (« Cinetic Studio 3.1 ») — MIT, © 2026 Leon Lin : interdits et grille de 20 points, grammaire du film (histoire en 5 lignes, raccords, rythme), formats courts, 15 mondes graphiques, règles de son mesurées.
- `scripts/tempo.py`, `scripts/fichier_check.py` : réécrits depuis les idées de `tempo.py` et `review.py` de Cinetic (mêmes seuils de mesure), sans reprendre le code.
- `skills/sound-design/references/sons-libres.json` : catalogue de liens (jamais l'audio) ← `sfx-catalogue.json` et `music-shortlist.json` de Cinetic, mesures du 2026-11 ; licences des sources : Mixkit, Kenney (CC0), musiques Mixkit sans crédit et CC BY 4.0 (crédit obligatoire, repris dans `credits.md`).

## Méthode adaptée
- `skills/persona-review`, `agents/video-persona.md`, `agents/video-critic.md`, `agents/video-scorer.md` : boucle persona → test → critique → note /10 → correction, adaptée à la vidéo ← ohvignas/persona-loop @ 6a49ba4 (MIT, ILLITH SAS)
