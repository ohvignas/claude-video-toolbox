---
name: rush-edit
description: Monter des rushes parlés (vlog, interview, tuto, podcast vidéo) par la transcription - retirer hésitations et blancs, couper sur frontières de mots, EDL, sous-titres, étalonnage, auto-évaluation. Inspiré de browser-use/video-use. Utiliser quand l'utilisateur dépose des rushes et veut un final.mp4.
---

# Montage texte d'abord (méthode video-use)

Le modèle **lit la transcription**, il ne regarde pas la vidéo. Visuel seulement aux points de décision.

Pipeline : Transcrire → Empaqueter → Raisonner → EDL → Rendre → Auto-évaluer (≤ 3 passes).

0. **Dérush rapide (option)** : `auto-editor rush.mp4 --edit audio:threshold=4% --margin 0.15s -o 3-montage/rough.mp4` coupe tous les blancs d'un coup. Export timeline : `--export resolve` / `premiere` / `final-cut-pro`.
1. **Transcrire** : `${CLAUDE_PLUGIN_ROOT}/scripts/run captions.py rush.mp4 --lang fr` (faster-whisper) → mots horodatés. Payant plus riche : ElevenLabs Scribe.
2. **Candidats de coupe** : frontières de mots + silences (`ffmpeg -af silencedetect=n=-35dB:d=0.35`). Retirer fillers (« euh », « du coup », répétitions, faux départs).
3. **EDL** dans `3-montage/edl.json` : `[{"src":"rush.mp4","in":12.48,"out":31.02,"note":"intro"}]`. Montrer le plan à l'utilisateur, confirmer, puis exécuter.
4. **Rendu** : chaque segment réencodé précis à la frame, **fondu audio 30 ms** à chaque coupe (`afade=t=in:d=0.03`, `afade=t=out:st=…:d=0.03`), concat, étalonnage léger (`eq=contrast=1.05:saturation=1.1`), sous-titres incrustés selon le style (`sous_titres.mots_par_carton` et `casse` de `style.json`, appliqués par `captions.py` ; `--mots N` pour forcer), dans la zone sûre du format.
5. **Timeline view** aux coupes : `ffmpeg -ss T-1 -t 2 -i out.mp4 -vf "fps=8,scale=320:-1,tile=16x1" cut_T.png` + `showwavespic` → vérifier coupe nette, pas de mot tronqué.
6. **Auto-éval** : `/video-qa` puis corriger et re-rendre (max 3 passes) avant de montrer.
7. **Mémoire** : `PROJET.md` du projet (décisions, versions). Rushes dans `1-sources/`, jamais modifiés ; travail dans `3-montage/`.


Titres, sous-titres animés, overlays : HyperFrames (registre d'effets via `hyperframes:hyperframes-registry`). Le montage final peut lui-même être une composition HyperFrames (`${CLAUDE_PLUGIN_ROOT}/scripts/hf timeline ...`).

Projet de référence complet (MIT) : `git clone https://github.com/browser-use/video-use ~/Developer/video-use && ln -sfn ~/Developer/video-use ~/.claude/skills/video-use` (nécessite `ELEVENLABS_API_KEY`).

## Noms propres
Whisper écorche les noms de marque (testé : « Claude Code » → « l'autre code »). Passer `--glossary "Claude Code, NomDeMarque"` à `captions.py`, ou les lister une fois pour toutes dans `~/.video-toolbox/glossary.txt` (un par ligne, lu automatiquement). Toujours relire le `.srt` avant de graver les sous-titres. Les hésitations sont souvent transcrites comme de vrais mots (« euh » → « eux. », « heu » → « œufs ») : les repérer avec le silence qui suit et le score du mot dans `.words.json`, pas avec le glossaire. Cartons : ≤ 42 caractères par ligne, 2 lignes, ≤ 6 s.
