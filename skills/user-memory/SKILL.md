---
name: user-memory
description: Lire, remplir et mettre à jour la mémoire de l'utilisateur video-toolbox (~/.video-toolbox) - identité, formats, charte, style de montage, comptes, budget, modèles favoris. Utiliser au premier lancement, pour /video-setup, et dès que l'utilisateur exprime une préférence durable.
---

# Mémoire utilisateur

Dossier : `~/.video-toolbox/` (ou `$VIDEO_TOOLBOX_HOME`). Créé automatiquement au premier démarrage de session par le hook du plugin.
| Fichier | Contenu |
|---|---|
| `MEMORY.md` | profil : qui, formats, charte, style de montage, comptes (ids seulement), budget, matériel |
| `models.md` | classement en cache + historique des modèles choisis avec coût et note |
| `assets.md` | avatars, voix, plans réussis, musiques, LUT, prompts qui marchent |
| `Projets video/Styles/` | style guides (un par client ou marque) : skill `style-guide` |
| `projects/index.md` | liste des projets (date, nom, dossier) ; le détail vit dans `PROJET.md` de chaque dossier projet |

## Règles
- **Jamais de clé API ni mot de passe** dans ces fichiers : seulement des ids (voice_id, avatar_id). Les clés restent en variables d'environnement.
- Lire `MEMORY.md` avant toute tâche vidéo et l'appliquer sans redemander.
- Mettre à jour quand l'utilisateur dit une préférence durable (« toujours », « jamais », « mes sous-titres c'est... ») : dire en une ligne ce qui est noté.
- Préférence d'un seul projet → `PROJET.md` du projet, pas `MEMORY.md`.
- Garder `MEMORY.md` court (< 150 lignes) : remplacer, ne pas empiler.

## /video-setup (questionnaire)
Poser les questions par blocs de 3 au plus, dans cet ordre : identité et plateformes → style guide de sa propre marque (skill `style-guide` : créer le premier style, déposer logo et polices avec `style.py add`) → style de montage → comptes disponibles (HeyGen, ElevenLabs, OpenRouter, Higgsfield) et ids → budget et priorité qualité/prix/vitesse → matériel → où ranger les projets (`dossier_projets:`, défaut Films/Projets video) → noms propres pour `glossary.txt`. Proposer des défauts raisonnables (YouTube 16:9 + Shorts 9:16, sous-titres 2 mots, −14 LUFS). Remplir le fichier, passer `statut: rempli`, puis lancer `${CLAUDE_PLUGIN_ROOT}/scripts/run doctor.py` et dire ce qui manque.

- `glossary.txt` : noms propres (marques, invités, produits) que Whisper doit écrire juste. `/video-setup` demande les principaux ; ajouter chaque nom corrigé à la main dans un .srt.
