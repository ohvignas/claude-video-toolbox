---
name: model-selection
description: Choisir le meilleur modèle IA (vidéo, image, voix, avatar) à chaque génération - prix live, classement à jour, préférences et budget de l'utilisateur - puis faire choisir l'utilisateur et noter le choix en mémoire. À utiliser AVANT tout appel payant à OpenRouter, Higgsfield, HeyGen ou ElevenLabs.
---

# Sélection de modèle (à chaque génération)

> Connecteur : celui du plugin OU celui du compte claude.ai (« Openrouter MCP », « ElevenLabs », « Heygen MCP ») : chercher ses outils par nom avant de conclure qu'il manque. Une connexion `/mcp` ne s'applique qu'aux sessions ouvertes après.

Ne jamais choisir un modèle de mémoire ni par défaut silencieux : les modèles et prix changent chaque semaine.

## 1. Lire le contexte
- `~/.video-toolbox/MEMORY.md` : budget par plan/vidéo, priorité (qualité/prix/vitesse), comptes disponibles.
- `~/.video-toolbox/models.md` : classement en cache + notes des choix passés (un modèle noté ≤ 2/5 est déconseillé).

## 2. Prix en direct
```bash
${CLAUDE_PLUGIN_ROOT}/scripts/run model_picker.py video --res 1080p --secs <durée du plan> --aspect 9:16 [--audio] [--image-input]
```
Prix OpenRouter live, sans clé. Les prix marqués `~estimé` sont calculés depuis un tarif au token : le dire.
Higgsfield : prix dans le catalogue https://docs.higgsfield.ai/docs/models.md. HeyGen / ElevenLabs : crédits du compte (outil `check_subscription` pour ElevenLabs).

## 3. Classement (rafraîchir si le cache a plus de 7 jours)
Lire les classements publics par vote humain à l'aveugle (récupérer la page, extraire top 10 et scores) :
- Vidéo (avec audio par défaut, le noter) : https://artificialanalysis.ai/video/leaderboard/text-to-video et https://artificialanalysis.ai/video/leaderboard/image-to-video
- Image : https://artificialanalysis.ai/image/leaderboard/text-to-image
- Secours : https://arena.ai/leaderboard/video/text-to-video, https://arena.ai/leaderboard/video/image-to-video, https://arena.ai/leaderboard/image/text-to-image (ex-lmarena ; scores non comparables à ceux d'Artificial Analysis : ne pas mélanger les deux sources dans un même classement)
Écrire dans `models.md` > « Classement en cache » : date, source, rang, modèle, score. Si une page ne se lit pas, le dire et utiliser le cache en précisant sa date.

## 4. Proposer, l'utilisateur choisit
Tableau de 3 à 5 options croisant prix × classement × contraintes (durée max, audio, image de départ, ratio) :
| # | Modèle | Rang | $/plan | Audio | Pourquoi |
Recommander une option (1re ligne) selon sa priorité mémoire, avec le coût total estimé du projet (nb plans × coût). Attendre son choix avant tout appel payant. Si le coût dépasse son budget mémoire, le signaler.

## 5. Noter
Après génération, ajouter une ligne dans `models.md` > « Mes choix » (date, projet, usage, modèle, durée, coût réel, note /5 demandée à l'utilisateur). Ces notes pèsent dans les recommandations suivantes.

## Style
Mettre en tête les `modeles_preferes` du style du projet (`3-montage/style/style.json`) s'ils sont dans le classement, sans masquer de meilleure option moins chère.
