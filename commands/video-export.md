---
description: Exporter une vidéo pour X, YouTube, vertical, GIF ou master
argument-hint: <fichier.mp4> <x|youtube|vertical (reels, tiktok, shorts)|gif|master>
---
Charge `render-export`. Lance `bash ${CLAUDE_PLUGIN_ROOT}/scripts/export.sh $ARGUMENTS`, (dans un projet, le fichier sort dans `5-exports/`), puis mesure loudness et taille du fichier final et rapporte les chiffres.
