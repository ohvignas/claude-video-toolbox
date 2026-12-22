---
name: rush-gen
description: Créer des rushes de toutes pièces sans tournage - avatar parlant (HeyGen), plans B-roll IA (OpenRouter, Higgsfield), voix off et musique (ElevenLabs), puis les monter. Utiliser quand l'utilisateur n'a pas de vidéo et veut en générer une à partir d'un sujet, d'un script ou d'images.
---

# Générer des rushes

Pipeline : Script → découpage en plans → choix des modèles → génération → contrôle → montage.

1. **Mémoire** : lire `~/.video-toolbox/MEMORY.md` (avatar, voix, budget, style, formats). Si vide, proposer `/video-setup`.
2. **Script** : texte parlé + liste de plans dans `3-montage/shotlist.json` :
   `[{"id":"s01","type":"avatar|broll|image|motion","dur":6,"texte":"...","prompt":"...","ratio":"9:16","image_depart":null}]`
   Prompts chiffrés (objectif mm, lumière K, mouvement caméra, hex) comme dans `motion-film`, jamais « cinématique ».
   Le type de chaque plan vient de `direction-premium` (`3-montage/plans.json`), qui remplace alors `shotlist.json`.
3. **Choix des modèles** : skill `model-selection` pour chaque type de plan → tableau prix × classement → l'utilisateur choisit. Afficher le coût total avant de lancer.
4. **Générer** (par type) :
   | Type | Outil |
   |---|---|
   | Présentateur / avatar parlant | MCP `heygen` (avatar_id et voix de la mémoire) ou modèle avatar d'OpenRouter |
   | B-roll vidéo | MCP `openrouter` (`generate-video` puis `get-video`) ou `scripts/higgsfield_gen.py` |
   | Image fixe / première image | OpenRouter images, Higgsfield Soul |
   | Personnage détouré, décor en calques | voir `direction-premium/references/personnages-calques.md` |
   | Voix off | MCP `elevenlabs` text_to_speech (voice_id mémoire) |
   | Musique / bruitages | MCP `elevenlabs` compose_music / text_to_sound_effects |
   | Motion design / titres | HyperFrames (+ règles `motion-film`) |
   Tout ranger dans `2-generes/<id>.<ext>` et tracer prompt + modèle + coût dans `2-generes/log.jsonl` (et le coût dans `PROJET.md`).
   Max 2 générations en parallèle. Un plan raté : 1 nouvel essai avec prompt corrigé, puis demander.
5. **Contrôler chaque plan** : planche contact (`ffmpeg -vf fps=2,tile`) + `motion_graph.py` (pas de plan figé), mains/visages/texte déformés → refaire.
6. **Monter dans HyperFrames** : voix off = horloge (`captions.py` sur la voix → mots horodatés → durées des plans), une scène par plan, sous-titres et titres HyperFrames, `${CLAUDE_PLUGIN_ROOT}/scripts/hf render`, puis `/video-qa` et `/video-export`.
7. **Mémoire** : noter modèles et notes (`model-selection` étape 5), ajouter les assets réussis dans `~/.video-toolbox/assets.md`.

Appels payants : toujours confirmés par l'utilisateur, avec montant.

## Musique sans budget
Pas de génération payante : proposer une piste libre de droits que l'utilisateur télécharge lui-même (YouTube Audio Library, Pixabay Music, Free Music Archive en CC-BY), rangée dans `Styles/<style>/sons/` avec sa licence notée dans `STYLE.md` (section Légal). Sinon, pas de musique : un film de 15 s ou moins tient avec voix + bruitages.

## Style
Chaque prompt finit par `STYLE.generation.suffixe_prompt` (`3-montage/style/style.json`), respecte `negatif` et `ratio`, et part des `modeles_preferes` dans `model-selection`. Les images de référence du style (`style/references`) servent d'image d'entrée quand le modèle l'accepte.
