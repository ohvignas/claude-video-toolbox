# video-toolbox : la logique en 1 page

Tout le montage vidéo se fait dans Claude Code ou Codex (Codex : lire aussi `AGENTS.md`). Un outil par métier, HyperFrames au centre.

## 0. Toujours un style guide
Un style guide = la charte d'un client ou d'une marque (couleurs, polices, logo, mouvement, montage, sous-titres, voix, musique, prompts IA, ton, formats, interdits). Dossier : `<Projets video>/Styles/<nom>/` (`STYLE.md` + `style.json` + logos, polices, sons, références).
- Au début de chaque session vidéo : `style.py current`. Pas de style client → `defaut` (livré) ; proposer `/video-style` si la vidéo est pour une marque.
- Logo, police, couleur, jingle, voix donnés par l'utilisateur → `style.py add <style> <fichier>` (pas `1-sources/`).
- `style.py apply <style>` copie le style dans `3-montage/style/` : tout s'en sert, rien en dur.

Mise à jour auto chaque jour (`maj_auto.sh`) ; option absente → `/video-update`.
Premier lancement ou outil, compte, clé qui manque → `/video-start` (skill `demarrage`) ; prérequis par système : `PREREQUIS.md` (tiré de `dependances.json`).

## 1. Chaque vidéo = un dossier projet
`scripts/run projet.py new "<nom>" --format 16:9|9:16|1:1 --style <style>` crée :
```
<Films>/Projets video/
  Styles/<client>/   les style guides (un par client ou marque)
  AAAA-MM-JJ-nom/    un projet :
    PROJET.md        fiche : style, brief, horloge, décisions, coûts, versions, liens
    CLAUDE.md        règles du projet
    1-sources/       fichiers fournis, jamais modifiés
    2-generes/       voix, musique, plans IA + log.jsonl (prompt, modèle, coût)
    3-montage/       HyperFrames, style/ (copie figée du style), timing.json, sous-titres
    4-controle/      rapports QA chiffrés
    5-exports/       fichiers finaux par plateforme
    6-publication/   titres, descriptions, liens
```
Projet courant : `projet.py current`. Les scripts écrivent seuls au bon endroit.

## 2. Qui fait quoi
| Métier | Outil |
|---|---|
| Créer, animer, monter, titrer | HyperFrames (plugin officiel, skills `hyperframes:*`) + GSAP + règles `motion-film` |
| Presets d'animation | `library/` + skill `motion-presets` |
| Dérush, sous-titres | auto-editor + faster-whisper (`captions.py --glossary`) |
| Générer des plans | OpenRouter (Higgsfield en option), avatar HeyGen |
| Son | ElevenLabs ; rythme : `beats.py` |
| 3D, image | Blender, rembg, Real-ESRGAN |
| Rendre | `/video-render` (`rendu.py` : plan, brouillon, final, master, overlay, 4k, batch), `perf_lint.py` avant |
| Contrôler | `motion-qa`, `scripts/hf check`, agent `video-reviewer` |
| Analyser une vidéo de référence | `/video-inspire <lien|fichier>` : yt-dlp (YouTube, Instagram, X, TikTok, Facebook…), mesures, image par image, IA avec le son, recette chez nous (`inspire.py`) |
| Référentiel métier | skill `metier-video` : termes et repères chiffrés de monteur, réalisateur, motion designer, social media |
| Revue qualité client | `/video-review` : persona client, critique image par image (`frames.py`), note /10, panel pro IA (vidéo entière avec le son : client, monteur, réalisateur, social media, `gemini_review.py`), boucle jusqu'à 8/10 et au prix visé |
| Moteur qui regarde et écoute | GPT-6.3 Astra dans Codex ou par Codex (sans clé), sinon Gemini par OpenRouter (`moteur_ia.py`) |
| Exporter, publier | `export.sh` (FFmpeg), treg |

## 3. Le déroulé
style guide → vidéo de référence (`/video-inspire`) → brief chiffré → horloge (`timing.json`) → construire → captures + 1 tour de correction → `scripts/hf check` → `scripts/hf preview` (l'utilisateur regarde) → rendu brouillon (`/video-render plan|brouillon`) → `/video-qa` → rendu final → `/video-review` (≥ 8/10, prix justifié) → `/video-export` → `/video-publish`.
CLI HyperFrames : toujours `scripts/hf <commande>` (lanceur du plugin officiel, télémétrie coupée), jamais `npx hyperframes` dans un projet.

## 4. Règles d'or
- Des chiffres, pas des adjectifs : durées en s, tailles en px, amortissement 1.0 / 0.8 / 0.5.
- Fini = export + QA chiffrée PASS (conformité au style comprise) + revue persona ≥ 8/10 sur chaque dimension + `PROJET.md` à jour. Le relecteur n'est jamais celui qui a construit.
- Génération payante : montrer modèles, prix, classement ; l'utilisateur choisit.
- Publication : récapitulatif, un « oui » par plateforme, privé par défaut.
- Jamais de clé dans le chat ou un fichier : connecteurs par compte (`/mcp`), sinon `/video-keys` (trousseau).
- Connecteurs : ceux du plugin (`plugin:video-toolbox:*`) OU ceux du compte claude.ai (« Openrouter MCP », « ElevenLabs », « Heygen MCP »). Chercher les outils par nom (`generate-video`, `list_avatars`…) avant de dire qu'un accès manque.
- Sandbox Bash : `say`, ffmpeg, écritures dans `~/.video-toolbox` ou les projets échouent parfois avec des messages trompeurs (« No space left », « Operation not permitted ») : relancer hors sandbox.
- Mémoire : `~/.video-toolbox/MEMORY.md` (profil, formats, budget, liste des styles). La relire, la tenir à jour.

## 5. Commandes
`/video-start` `/video-setup` `/video-style` `/video-new` `/video-inspire` `/video-edit` `/video-generate` `/video-models` `/video-render` `/video-qa` `/video-review` `/video-export` `/video-publish` `/video-keys` `/video-update`
