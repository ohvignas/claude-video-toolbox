---
name: faster-whisper
description: Transcription rapide locale (CPU/GPU) avec mots horodatés, sous-titres SRT. Défaut du plugin.
---

# faster-whisper

`pip install faster-whisper` (MIT)
Script : `${CLAUDE_PLUGIN_ROOT}/scripts/run captions.py in.mp4 --model small --lang fr` → `.srt` + `.words.json`.
Modèles : tiny/base/small/medium/large-v3 ; `vad_filter=True` retire les silences.

## Noms propres
Whisper écorche les noms de marque (testé : « Claude Code » → « l'autre code »). Passer `--glossary "Claude Code, NomDeMarque"` à `captions.py`, ou les lister une fois pour toutes dans `~/.video-toolbox/glossary.txt` (un par ligne, lu automatiquement). Toujours relire le `.srt` avant de graver les sous-titres. Cartons : ≤ 42 caractères par ligne, 2 lignes, ≤ 6 s.
