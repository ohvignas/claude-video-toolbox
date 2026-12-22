# video-toolbox : la logique en 1 page

Tout le montage vidéo se fait dans Claude Code ou Codex (Codex : lire aussi `AGENTS.md`). Un outil par métier, HyperFrames au centre.

## 0. Toujours un style guide
Un style guide = la charte d'un client ou d'une marque (couleurs, polices, logo, mouvement, voix, ton, interdits). Dossier : `<Projets video>/Styles/<nom>/` (`STYLE.md` + `style.json` + logos, polices, sons, références).
- Au début de chaque session vidéo : `style.py current`. Pas de style client → `defaut` (livré) ; proposer `/video-style` si la vidéo est pour une marque.
- Logo, police, couleur, jingle, voix donnés par l'utilisateur → `style.py add <style> <fichier>` (pas `1-sources/`).
- `style.py apply <style>` copie le style dans `3-montage/style/` : tout s'en sert, rien en dur.

Mise à jour auto chaque jour (`maj_auto.sh`) ; option absente → `/video-update`.
Premier lancement ou outil, compte, clé qui manque → `/video-start` (skill `demarrage`) ; prérequis par système : `PREREQUIS.md` (tiré de `dependances.json`).

## 1. Chaque vidéo = un dossier projet
`scripts/run projet.py new "<nom>" --format 16:9|9:16|1:1 --style <style>` crée :
`PROJET.md` (brief, décisions, coûts, versions) · `1-sources/` fournis, jamais modifiés · `2-generes/` voix, musique, plans IA, `log.jsonl` · `3-montage/` HyperFrames, `style/`, `timing.json`, `plans.json` · `4-controle/` · `5-exports/` · `6-publication/`.
Dossier : `<Films>/Projets video/AAAA-MM-JJ-nom/`, à côté de `Styles/<client>/`.
Projet courant : `projet.py current`. Les scripts écrivent seuls au bon endroit.

## 2. Le circuit : qui fait quoi, dans quel ordre
Niveau par défaut : premium. Reprendre un projet : `scripts/run circuit.py suite` dit quoi appeler. Pas d'étape sans le feu vert de la précédente.

| | Étape | Commande | Qui | Skills | Sortie | Feu vert |
|---|---|---|---|---|---|---|
| 1 | Cadrer | `/video-new` | video-director | video-toolbox, style-guide, metier-video | `PROJET.md (brief), 3-montage/style/` | brief chiffré |
| 2 | Écrire et dire | `/video-new` | video-director | elevenlabs, faster-whisper | `3-montage/timing.json` | script : oui de l'utilisateur |
| 3 | Décider | `/video-plan` | video-director | direction-premium, motion-presets | `3-montage/plans.json` | plans.py verifier : OK |
| 4 | Noter le plan | `/video-plan` | video-persona, video-scorer | persona-review | `4-controle/revue-storyboard/` | 8/10, puis storyboard et prix : oui de l'utilisateur |
| 5 | Fabriquer les plans | `/video-generate` | constructeur | rush-gen, model-selection, rembg, blender-3d | `2-generes/` | chaque clip regardé en planche |
| 6 | Monter | `/video-new` | constructeur | hyperframes:hyperframes, motion-film, gsap-* | `3-montage/index.html` | prevol.mjs : rendu autorisé |
| 7 | Rendre | `/video-render` | constructeur | render-export | `3-montage/renders/` | contrôles PASS |
| 8 | Mesurer | `/video-qa` | video-reviewer | motion-qa, eyes | `4-controle/` | tout PASS |
| 9 | Juger | `/video-review` | video-critic, video-scorer | persona-review | `4-controle/revue-persona/` | 8/10 partout, prix justifié |
| 10 | Livrer | `/video-export` | constructeur | render-export, ffmpeg | `5-exports/` | fichier mesuré |
| 11 | Publier | `/video-publish` | constructeur | publish | `6-publication/` | un oui par plateforme |

À tout moment : `/video-start` installer, brancher les comptes · `/video-setup` mémoire · `/video-style` charte d'une marque · `/video-inspire` analyser une référence, avant Cadrer · `/video-edit` rushes filmés : couper d'abord, puis reprendre à Décider · `/video-models` modèles et prix · `/video-keys` clés · `/video-update` tout mettre à jour.
Qui décide : `direction-premium` choisit les techniques, l'utilisateur valide le script, le storyboard, le prix et la publication. Qui construit ne note jamais.

## 3. Outils
`scripts/hf <commande>`, jamais `npx hyperframes` · socle premium `library/premium/` · presets `library/` (`motion-presets`) · plans IA : OpenRouter ou fal, Higgsfield, avatar HeyGen · son : ElevenLabs, `beats.py` · 3D : Three.js pré-rendu (`rendre3d.mjs`), Blender · image : `detourer.sh`, rembg, Real-ESRGAN · IA qui regarde et écoute : `moteur_ia.py` · export : FFmpeg, treg.

## 4. Règles d'or
- Des chiffres, pas des adjectifs : s, px, amortissement 1.0 / 0.8 / 0.5.
- Fini = export + QA PASS (style compris) + revue ≥ 8/10 partout + `PROJET.md` à jour.
- Corriger : `passages.py`, 4 passages au plus, seuls les plans qui bloquent, puis un rendu complet.
- Génération payante : modèles, prix et classement montrés, puis « oui ».
- Publication : récapitulatif, privé par défaut.
- Jamais de clé dans le chat ou un fichier : connecteurs par compte (`/mcp`), sinon `/video-keys` (trousseau).
- Connecteurs : ceux du plugin (`plugin:video-toolbox:*`) OU ceux du compte claude.ai (« Openrouter MCP », « ElevenLabs », « Heygen MCP »). Chercher les outils par nom (`generate-video`, `list_avatars`…) avant de dire qu'un accès manque.
- Sandbox Bash : `say`, ffmpeg, écritures dans `~/.video-toolbox` ou les projets échouent parfois avec des messages trompeurs (« No space left ») : relancer hors sandbox.
- Mémoire : `~/.video-toolbox/MEMORY.md` : la relire, la tenir à jour.
