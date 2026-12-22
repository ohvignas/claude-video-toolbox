---
description: Exporter une vidéo pour X, YouTube, vertical, GIF ou master
argument-hint: <fichier.mp4> <x|youtube|vertical (reels, tiktok, shorts)|gif|master>
---
Charge `render-export`. Lance `bash ${CLAUDE_PLUGIN_ROOT}/scripts/export.sh $ARGUMENTS`, (dans un projet, le fichier sort dans `5-exports/`), puis mesure loudness et taille du fichier final et rapporte les chiffres.

Vidéo de formation : la livrer avec ses ressources, dans `5-exports/ressources/`. `${CLAUDE_PLUGIN_ROOT}/scripts/run ressources.py transcription <film.srt> "<titre>" <chapitres.json>` (chapitres calés sur le début d'une phrase), écrire `lecon.md` (objectif, essentiel, exercice) et `fiche.html` (l'essentiel, puis l'exercice à remplir), tirés du script et de rien d'autre, puis `ressources.py pdf fiche.html transcription.html`, regarder les PDF, et `ressources.py verifier`. Il manque un fichier : la vidéo n'est pas livrée. Mise en ligne sur la plateforme de cours : vidéo avec ses chapitres, texte de la leçon, fichiers en pièces jointes, après l'accord de l'utilisateur.
