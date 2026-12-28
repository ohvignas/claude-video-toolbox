---
name: video-toolbox
description: Point d'entrée montage / motion design vidéo dans Claude Code et Codex. Utiliser dès qu'on parle de vidéo, film, boucle, animation, montage, rushes, motion design, sous-titres, avatar, voix off, export YouTube/X/TikTok. Applique la stack (un outil par métier, HyperFrames au centre), la mémoire utilisateur et les règles de qualité.
---

# Video Toolbox — routeur

**Principe : un outil par métier, tout dans Claude Code.** Ne pas proposer d'alternative à l'outil de la stack sauf demande explicite. Stack complète : `${CLAUDE_PLUGIN_ROOT}/stack.json`.

| Métier | Outil | Skills |
|---|---|---|
| **Choix des techniques, plan complet, montage premium (par défaut)** | video-toolbox (`plans.py`, `library/premium/`) | `direction-premium` |
| Style guide (charte client/marque) | video-toolbox | `style-guide` |
| Création, motion, montage final, titres, sous-titres | **HyperFrames** | `hyperframes:hyperframes` (lire en premier), `hyperframes:hyperframes-cli`, `hyperframes:hyperframes-registry`, `gsap-*`, règles `motion-film` |
| Presets d'animation (titres, transitions, bandeaux, logo, données) | video-toolbox (`library/`) | `motion-presets` |
| Dérush de rushes parlés | video-use + auto-editor + faster-whisper | `rush-edit` |
| Générer des rushes (sans tournage) | OpenRouter (+ Higgsfield si compte) | `rush-gen`, `model-selection` |
| Avatar / présentateur | HeyGen | `heygen`, `hyperframes:media-use` |
| Voix, musique, bruitages | ElevenLabs | `elevenlabs`, `elevenlabs-*` |
| 3D | Blender | `blender-3d`, `blender-*` |
| Détourage, upscale | rembg, Real-ESRGAN | `rembg`, `real-esrgan` |
| Musique → rythme | librosa | `librosa` |
| Son (effets secs, silences, niveaux, sons et musiques libres avec crédits) | `sons.py` | `sound-design` |
| Contrôle qualité | motion-qa, hyperframes check, claude-eyes | `motion-qa`, `eyes` |
| Rendu (profils, vitesse, formats, variantes) | HyperFrames CLI + `rendu.py`, `perf_lint.py` | `render-export` (+ `references/hyperframes-rendu.md`) |
| Encodage, export | FFmpeg | `ffmpeg`, `render-export` |
| Publier | treg (YouTube, TikTok, Instagram, Facebook, LinkedIn) | `publish` |

Dans Codex : lire d'abord `AGENTS.md`, section « Dans Codex », à la racine du plugin (deux niveaux au-dessus de ce fichier).

## Avant toute tâche
0. Savoir où on en est : `${CLAUDE_PLUGIN_ROOT}/scripts/run circuit.py suite` (étape, commande, rôle, skills). Le circuit complet : `circuit.py` sans argument.
1. Lire la mémoire `~/.video-toolbox/MEMORY.md` (injectée au démarrage). Non remplie → proposer `/video-start`.
2. Projet et style : `projet.py current` et `style.py current`. Pas de style client → `defaut` (livré) ; proposer `/video-style` si la vidéo est pour une marque (`style-guide`).
3. Clé manquante → `/video-keys` (page locale sécurisée). Ne jamais demander une clé dans le chat ni l'écrire dans un fichier.
4. Génération payante → `model-selection` d'abord, choix de l'utilisateur, coût affiché.

## Commandes
`/video-start` démarrage guidé · `/video-setup` mémoire · `/video-style` style guide · `/video-keys` clés · `/video-new` créer · `/video-plan` décider les techniques et faire noter le plan · `/video-inspire` analyser une vidéo de référence (lien ou fichier) · `/video-edit` monter des rushes · `/video-generate` générer sans tournage · `/video-models` modèles IA · `/video-qa` contrôle · `/video-render` rendre par profil (plan, brouillon, final, master, overlay, 4k, batch) · `/video-review` revue client image par image, notée /10 · `/video-export` livrer · `/video-publish` mettre en ligne · `/video-update` mettre à jour la stack

## Règles d'or
0. Toute création passe par `direction-premium` : le plugin choisit seul la meilleure technique pour chaque plan et écrit `plans.json`. L'utilisateur valide le storyboard et le prix.
1. L'horloge d'abord (timing / voix off / beats), tout en dérive.
2. Des chiffres, pas d'adjectifs (hex, mm, K, bpm, amortissement, cubic-bezier).
3. Mesurer le mouvement, pas des images fixes (`/video-qa`).
4. Fini = vidéo complète rendue + chaque contrôle chiffré + notes de version.
5. Le relecteur n'est jamais le constructeur (agent `video-reviewer`).
6. Avant livraison : `/video-review` (skill `persona-review`) : critique image par image + panel pro IA, GPT-6.3 Astra ou Gemini (vidéo entière avec le son), 8/10 minimum sur chaque ligne et verdict prix OUI.
7. Itérer en effort Medium, construire en High.
