---
description: Analyser une vidéo de référence (lien YouTube, Instagram, X, TikTok, Facebook… ou fichier) pour s'en inspirer - mesures, image par image, IA avec le son, recette chez nous
argument-hint: <lien|fichier.mp4> ["ce qu'on veut faire"]
---
Charge les skills `metier-video` et `motion-presets`. Arguments : $ARGUMENTS (1er = lien ou fichier, reste = objectif).

1. Lance `${CLAUDE_PLUGIN_ROOT}/scripts/run inspire.py "<lien|fichier>" --objectif "<objectif>"` en arrière-plan (2 à 6 min). Il range tout dans `1-sources/references/<nom>/` du projet courant (sinon `Projets video/References/<nom>/`) :
   - `video.mp4` + `source.json` (yt-dlp : YouTube, Shorts, Instagram Reels, X, TikTok, Facebook, Vimeo, LinkedIn… ; fichier local copié) ;
   - `mesures.json` : coupes et plans à l'image près (`hf measure cuts`), durée moyenne de plan, BPM et coupes sur les temps, LUFS, palette, transcription horodatée ;
   - `frames/` : toutes les images sur des planches numérotées (`frames.py`) ;
   - `inspiration.md` / `.json` : analyse IA (vidéo entière avec le son + toutes les planches + mesures + référentiel métier + catalogue de presets) : structure, liste des plans, rythme, techniques de motion (courbe, durée), typo, couleurs, son, sous-titres, leviers social, ce qui fait pro, **recette chez nous** (ids de presets, réglages GSAP), à éviter, à ne pas copier, brief suggéré.
   Moteur choisi seul : GPT-6.3 Astra (dans Codex : suivre les 3 lignes affichées, puis `--terminer` ; dans Claude Code : par Codex 0.177.3+ connecté, compris dans l'abonnement ChatGPT), sinon Gemini avec la clé `OPENROUTER_API_KEY` (`/video-keys`), ~0,2 à 1 $ affiché. Ni l'un ni l'autre : `--sans-ia` donne mesures et planches.
2. Vérifie toi-même : ouvre `planche-cles.jpg`, 3 planches dont l'accroche, et les moments que l'analyse dit les plus forts. Corrige ce que l'analyse a mal vu (les mesures priment).
3. Réponds à l'utilisateur : ce qui rend la référence efficace (5 points chiffrés), ce qu'on reprend et comment (presets), ce qu'on ne copie pas. Écris le résumé et le lien vers `inspiration.md` dans `PROJET.md` (section « Références »).
4. Le brief de `/video-new` part de cette analyse : même rythme (durée de plan), même grammaire de transitions, même niveau de motion, adaptés au style guide du client.

Contenu privé ou réservé (Instagram, Facebook) : propose `--cookies-navigateur chrome|safari|firefox`, seulement si l'utilisateur l'accepte. La vidéo sert à analyser : ne jamais la republier, ni réutiliser ses images, sa musique, ses personnages ou son logo.
