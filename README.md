<p align="center">
  <img src="assets/readme/hero.jpg" alt="video-toolbox : toute la salle de montage vidéo dans Claude Code" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Claude_Code-plugin-D97757" alt="Plugin Claude Code">
  <img src="https://img.shields.io/badge/Codex-plugin-000000" alt="Plugin Codex">
  <img src="https://img.shields.io/badge/licence-MIT-2ea44f" alt="Licence MIT">
  <img src="https://img.shields.io/badge/gratuit-open_source-blue" alt="Gratuit et open source">
  <img src="https://img.shields.io/badge/moteur-HyperFrames-FF5E3A" alt="Moteur HyperFrames">
</p>

<p align="center"><b>Tu décris ta vidéo en français. Claude la crée, la monte, la contrôle et la publie.</b><br>
Pas de Premiere, pas d'After Effects, pas de clé à taper dans un terminal.</p>

---

## 🚀 Installer en 1 prompt

Ouvre Claude Code (ou Codex avec GPT-6.3 Astra) et colle :

```
Installe video-toolbox pour moi : lis https://raw.githubusercontent.com/ohvignas/claude-video-toolbox/main/INSTALL.md et suis toutes les étapes jusqu'au bout. Installe ce qui manque sur mon ordinateur, aide-moi à connecter mes comptes et mes clés, puis propose-moi un premier projet pour tester.
```

Claude te guide en 4 étapes. Tu n'as qu'à cliquer sur tes réponses.

| Étape | Ce que tu fais |
|---|---|
| **1. Installation** | rien, Claude installe tout en **dernière version** (3 à 10 min), puis le tient à jour seul chaque jour |
| **2. Tes comptes** | tu choisis ce que tu veux faire, tu te connectes si besoin |
| **3. Toi** | tu donnes ton nom et où tu publies |
| **4. Ta première vidéo** | un essai gratuit de 10 s à ton nom, ou ton idée |

Tu t'es arrêté en route ? Tape `/video-start`.

**Pas encore de compte ?** [ElevenLabs](https://try.elevenlabs.io/qjpi2lbnpyvn) (voix, musique) · [HeyGen](https://www.heygen.com/?sid=rewardful&utm_content=creator&utm_medium=affiliatebase&via=antoine-vigneau) (avatar) · [Higgsfield](https://higgsfield.ai?fpr=antoine-202303) (plans vidéo, optionnel) · [treg](https://treg.to/?ref=contact-xkfkg) (publication, données) · [OpenRouter](https://openrouter.ai) (vidéo, voix, musique à l'usage).
<sub>Les liens ElevenLabs, HeyGen, Higgsfield et treg sont des liens de parrainage : ils soutiennent le projet, sans surcoût pour toi.</sub>

---

## 🧭 Comment ça se passe

<p align="center"><img src="assets/readme/parcours.jpg" alt="Le parcours en 6 étapes : tu décris, style, brief et horloge, montage HyperFrames, contrôle chiffré, export et publication" width="100%"></p>

Une seule fois au départ : le prompt d'installation ci-dessus (ou `/video-start`). Ensuite, à chaque vidéo, ces 6 étapes. Tu as une vidéo qui te plaît ? Donne-la au départ (`/video-inspire <lien>`) : Claude l'analyse et part de là.

Avant chaque génération, l'agent te demande tes abonnements (ElevenLabs, HeyGen, Higgsfield, OpenRouter…), te montre les modèles avec leurs prix, et c'est toi qui choisis. Ça marche avec Claude Code, [Codex](INSTALL.md#codex), et aussi Gemini CLI ou Cursor ([INSTALL.md](INSTALL.md#autre-agent-gemini-cli-cursor)).

## 🎬 Le niveau premium, par défaut

Tu décris ta vidéo. Le plugin choisit seul la meilleure technique pour **chaque plan** :

| Ton plan montre | Le plugin fait |
|---|---|
| une personne, une époque | un plan filmé par IA, avec le titre géant derrière la personne |
| un objet, un mécanisme | une scène 3D avec une vraie caméra |
| un lieu, une idée | un plan filmé ou une image en relief |
| un chiffre, un schéma | du motion design animé |
| un logiciel | une vraie capture, avec zoom |

Le plan est vérifié par un script, puis noté par un client exigeant **avant** le montage : écran vide, image figée, texte trop petit ou effet diaporama sont refusés. Le rendu final est bloqué tant qu'un défaut grave reste.

**Qui fait quoi :**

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

Tu valides seulement quatre choses : le script, le storyboard, le prix et la publication. Tu reprends un projet ? L'IA lance `circuit.py suite` et sait quoi faire ensuite.

---

## 🎨 Un style guide par client

<p align="center"><img src="assets/readme/styles.jpg" alt="Un même titre rendu dans les 3 styles livrés : defaut (sombre, rose et violet), clair (crème, ombres franches), minimal (blanc, lignes fines)" width="100%"></p>

- **Chaque vidéo utilise un style.** 3 styles sont livrés : `defaut` (sombre, rose et violet, utilisé quand tu n'as rien précisé), `clair` et `minimal`. Pour une marque, Claude crée le sien avec toi (`/video-style`) : à partir de ton logo, de ton site, de Figma, d'une vidéo de référence, ou de 3 questions.
- **Tu donnes un logo, une police, un jingle ?** Claude le range seul dans le style et te propose la palette tirée du logo.
- **Tout suit le style** : couleurs et polices de HyperFrames, logo, mouvement, sous-titres, voix, musique, prompts de génération, ton des textes.
- **Vérifié par des mesures** : contraste du texte et part de l'image hors palette (PASS sous 3 %), avec les couleurs fautives nommées.
- **Une marque sans univers visuel ?** Claude propose l'un des **15 mondes graphiques** (grille de blocs, papier éditorial, affiche suisse, terminal, encre sur blanc…) avec ses règles de palette, de lumière et de typographie, adaptés de [Cinetic](https://github.com/Leonxlnx/cinetic) (MIT).

---

## 🔍 S'inspirer d'une vidéo, se faire juger comme un pro

**`/video-inspire <lien ou fichier>`** : colle un lien YouTube, Instagram, X, TikTok, Facebook, Vimeo, LinkedIn (et plus de 1 000 sites) ou donne une vidéo. Claude :
1. la récupère (yt-dlp) ;
2. la mesure : chaque coupe à l'image près, durée moyenne des plans, tempo de la musique et coupes sur le temps, volume, palette, texte parlé ;
3. met toutes ses images sur des planches numérotées ;
4. la fait regarder en entier, avec le son, par une IA (GPT-6.3 Astra ou Gemini), qui rend la liste des plans, le rythme, chaque technique de motion (courbe, durée), la typo, les couleurs, le son, les leviers social, et **la recette pour faire pareil** avec nos presets, plus un brief chiffré.

Résultat : `inspiration.md` dans le projet. Sans surcoût avec ton abonnement ChatGPT (par Codex), sinon environ 0,2 à 1 $ par analyse (Gemini). On reprend des techniques, jamais les images, la musique ou le logo de l'auteur.

**`/video-review --prix 10000`** : deux jurys qui n'ont rien construit.
- **Un client exigeant** regarde chaque image et note /10 avec preuve.
- **Un panel pro IA** : GPT-6.3 Astra (par Codex, sans clé) ou Gemini voit la vidéo entière avec le son et note 17 critères pour 4 métiers (client, chef monteur, réalisateur, social media) : rythme des plans, coupes, son, transitions, cohérence visuelle, finition, accroche, rétention, zones sûres…

La vidéo est corrigée jusqu'à **8/10 sur chaque critère** et « oui, je paie ce prix ». Les deux jurys parlent le même vocabulaire de pro, tiré du skill `metier-video` (termes et repères chiffrés de monteur, réalisateur, motion designer, social media).

---

## 🎞️ Presets d'animation

<p align="center"><img src="assets/readme/presets.jpg" alt="La bibliothèque de presets rangée par catégories ; le skill motion-presets en choisit et les pose sur la timeline" width="100%"></p>

<p align="center"><img src="assets/presets-demo.gif" alt="Six presets d'animation en 6 secondes : titre mot par mot, bandeau, barres, carte de progression, bouton d'appel à l'action, logo" width="640"></p>

**71 presets en 12 catégories** (fonds, texte et titres, bandeaux, transitions, lumière, interface, données, appels à l'action, logo, caméra, objets 3D…). Chacun entre, vit, sort, et prend ses couleurs, ses polices et son mouvement dans le style du projet : change de style, il change d'allure. L'agent les choisit seul grâce au skill `motion-presets`, tu n'as rien à écrire.

<p align="center"><img src="assets/presets-planche.jpg" alt="Planche de 12 presets rendus avec le style par défaut" width="100%"></p>

- **Le catalogue complet** : [`library/CATALOG.md`](library/CATALOG.md) (effet, durée, réglages de chaque preset).
- **Les voir tourner** : `scripts/galerie` lance la galerie en local (l'adresse s'affiche dans le terminal), avec le choix du style et du format (16:9 ou 9:16).

---

## 🗂️ Tout est rangé

<p align="center"><img src="assets/dossier.svg" alt="Un dossier par vidéo avec PROJET.md et 6 sous-dossiers" width="100%"></p>

Le dossier se crée dans `Films/Projets video/`, à côté du dossier `Styles/`. Tu peux changer cet emplacement dans ta mémoire, à la ligne `dossier_projets:`. `PROJET.md` garde l'historique : ce qui a été décidé, ce que ça a coûté, ce qui a été livré.

---

## ⚡ Rendu rapide, vérifié, sur la dernière version de HyperFrames

`/video-render` choisit les bons réglages selon ce que tu veux, rend, puis **vérifie le fichier** (durée, taille, nombre d'images = durée × cadence, transparence) et note le temps de rendu.

| Tu veux | Profil | Ce que ça fait |
|---|---|---|
| vérifier **un seul plan** | `plan --start 12 --end 15` | rend 3 secondes en qualité brouillon |
| itérer vite | `brouillon` | qualité brouillon, flou de mouvement coupé |
| livrer | `final` | qualité livraison, une image clé toutes les 2 s |
| un master de montage | `master` | ProRes 422 HQ |
| une incrustation transparente | `overlay` / `alpha-mov` | WebM ou ProRes 4444 avec transparence |
| la netteté maximale | `4k` | texte et formes en 4K, même mise en page |
| 50 vidéos avec des prénoms ou des prix différents | `batch lignes.json` | une composition, une vidéo par ligne, `manifest.json` |

**Mesuré sur le projet de test** (film de 10 s, 3 plans animés, Mac) : brouillon en **11 s**, final en **11 s**, 300 images sur 300, tous les contrôles PASS. Un plan de 1 s se vérifie en 5 s.
Avant le rendu, `perf_lint.py` repère ce qui rend un film lent ou instable (flous trop gros, `backdrop-filter` en série, images trop grandes, horloge ou `repeat: -1`, `data-no-timeline` manquant). Les 12 réglages de vitesse, les formats et les erreurs de rendu sont dans [`skills/render-export/references/hyperframes-rendu.md`](skills/render-export/references/hyperframes-rendu.md).
Le plugin lance **toujours la dernière version de la CLI HyperFrames** : elle se met à jour seule chaque jour (voir « Les mises à jour »).

---

## 🎯 Le goût, le rythme et le son, mesurés

Adapté de [Cinetic](https://github.com/Leonxlnx/cinetic) (MIT, Leon Lin), recalé sur HyperFrames :
- **Goût** : la liste des défauts qui font « généré » (fondu partout, dégradé violet, tremblement d'écran, texte en brouillard…) et une **grille de 20 points** passée sur la planche contact avant le rendu final.
- **Grammaire du film** : l'histoire en 5 lignes, les actes par durée, les 8 raccords qui portent le sujet et leur test, la courbe de rythme, 9 formats (boucle, signature de logo, teaser vertical, mise à jour, explicatif…).
- **Son** (`sound-design`, `sons.py`) : effets secs, jamais de cloche ni d'effet sur la fin, niveaux chiffrés, calage sur le tempo, **52 sons et 39 musiques libres** avec leur licence et le fichier de crédits écrit pour toi.
- **Contrôles** : `tempo.py` (où il ne se passe rien), `fichier_check.py` (images éclair, horodatage, synchro, spécification web), `sons.py mesure` (loudness, fin muette).

---

## 🧰 Un outil par métier

```mermaid
flowchart LR
    T([🙂 Toi]) -->|tu décris| C[Claude Code<br/>+ video-toolbox]
    C --> CR[🎬 Créer, animer, monter<br/>HyperFrames]
    C --> GE[✨ Générer des plans<br/>OpenRouter · Higgsfield · HeyGen]
    C --> SO[🎙️ Voix, musique<br/>ElevenLabs]
    C --> DE[✂️ Dérush, sous-titres<br/>auto-editor · Whisper]
    C --> IN[🔍 S'inspirer, juger<br/>yt-dlp · GPT-6.3 Astra ou Gemini]
    C --> QA[📏 Contrôler<br/>relecteur indépendant]
    C --> EX[📦 Exporter, publier<br/>FFmpeg · treg]
```

| Métier | Outil | Connexion |
|---|---|---|
| 🎬 Créer, animer, monter, titrer | **HyperFrames** + GSAP | inclus |
| ✂️ Dérush, sous-titres | auto-editor + faster-whisper | inclus |
| ✨ Générer des plans vidéo et images | **OpenRouter** (Veo, Seedance, Wan, Kling…) | ton compte |
| 🌀 Plans cinéma IA *(option)* | Higgsfield | ton compte (offre payante) |
| 🧑 Avatar présentateur, traduction | **HeyGen** | ton compte |
| 🎙️ Voix off, musique, bruitages | **ElevenLabs** | ton compte |
| 🧊 3D | Blender | local, aucun compte |
| 🖼️ Détourage, agrandissement | rembg, Real-ESRGAN | inclus |
| ⚡ Rendu (plan, brouillon, final, 4K, variantes) | `/video-render` sur la CLI HyperFrames à jour | inclus |
| 🔊 Son : effets secs, silences, niveaux, sons et musiques libres avec crédits | `sound-design` + `sons.py` | inclus |
| 📏 Contrôle qualité (mouvement, rythme, fichier, son, rendu lent) | motion-qa, `hyperframes check`, `tempo.py`, `fichier_check.py`, `perf_lint.py` | inclus |
| 🔍 Analyser une vidéo de référence | yt-dlp + GPT-6.3 Astra (par Codex), sinon Gemini | abonnement ChatGPT, sinon clé OpenRouter |
| ⭐ Revue pro (17 critères, vidéo entière avec le son) | GPT-6.3 Astra (par Codex), sinon Gemini | abonnement ChatGPT, sinon clé OpenRouter |
| 📤 Publier | **treg** (YouTube, TikTok, Instagram, Facebook, LinkedIn) | ton compte |

« Ton compte » = tu cliques **Authenticate** dans `/mcp`, comme « Se connecter avec Google ». Aucune clé à copier.

---

## ⌨️ Les 16 commandes

| Commande | À quoi ça sert |
|---|---|
| `/video-start` | démarrage guidé : installation, comptes, clés, premier projet |
| `/video-setup` | compléter ta mémoire en 5 min (style, charte, formats, budget) |
| `/video-style` | créer, compléter ou choisir le style guide d'un client |
| `/video-new` | créer une vidéo ou un motion design |
| `/video-plan` | choisir la meilleure technique pour chaque plan, faire noter le plan par un client exigeant, te montrer le storyboard sur une seule page (tous les visuels, puis chaque scène expliquée) et le prix |
| `/video-edit` | monter tes rushes |
| `/video-generate` | créer une vidéo sans tournage, avec l'IA |
| `/video-models` | voir les meilleurs modèles IA du moment, avec prix et classement |
| `/video-render` | rendre la vidéo : un plan, un brouillon, le final, un master, une incrustation transparente, la 4K ou une série de variantes, avec contrôle et chrono |
| `/video-qa` | contrôler la vidéo avec des mesures |
| `/video-inspire` | colle un lien (YouTube, Instagram, X, TikTok, Facebook…) ou une vidéo : analyse pro image par image avec le son, et la recette pour faire pareil |
| `/video-review` | revue client image par image + panel pro IA (vidéo entière avec le son), notée /10, corrigée plan par plan en 4 passages au plus, puis un seul rendu complet |
| `/video-export` | exporter pour YouTube, vertical, X, GIF ou master |
| `/video-publish` | publier sur les réseaux |
| `/video-keys` | ranger une clé dans le trousseau (rarement utile) |
| `/video-update` | tout mettre à jour maintenant (sinon c'est fait seul chaque jour) |

---

## 🛡️ Ce qui ne se fait jamais sans toi

<p align="center"><img src="assets/readme/garde.jpg" alt="Quatre garde-fous : ton choix avant de payer, ton oui avant de publier, aucune clé dans le chat, tes rushes intacts" width="100%"></p>

- 💸 **Aucune génération payante sans ton choix** : tu vois le modèle, le prix et le classement avant.
- 📣 **Aucune publication sans ton oui**, un oui par réseau, en privé par défaut.
- 🔑 **Aucune clé dans le chat ni dans un fichier** : connexion par compte, sinon le trousseau de ton ordinateur.
- 📁 **Tes fichiers d'origine ne sont jamais modifiés** (`1-sources/`).

---

<details>
<summary><b>🧠 La mémoire</b></summary>

Au premier lancement, `~/.video-toolbox/` est créé. On y trouve ton profil, ta charte, tes formats, ton style de montage, tes comptes (identifiants seulement), ton budget, les noms propres à bien écrire dans les sous-titres, l'historique des modèles IA utilisés (avec coût et note), et la liste de tes projets. Claude la relit à chaque session.
</details>

<details>
<summary><b>🔑 Le coffre de clés</b></summary>

Les connecteurs n'ont pas besoin de clé. Pour les rares scripts qui en demandent une (l'analyse et la revue, quand Codex n'est pas là, lisent la clé OpenRouter), `/video-keys` ouvre une page locale. La clé part directement dans le trousseau du système (Trousseau macOS, Gestionnaire d'identification Windows, trousseau Linux). Elle n'est jamais écrite dans un fichier ni réaffichée. La page n'écoute que sur ton ordinateur (127.0.0.1), elle est protégée par un jeton unique et se ferme seule après 15 min.
</details>

<details>
<summary><b>🔄 Les mises à jour</b></summary>

- **Automatique, tous les jours** : à l'ouverture de Claude Code (ou Codex), le plugin installe en arrière-plan **la dernière version** de tout : HyperFrames (CLI et plugin officiel de HeyGen), video-toolbox lui-même, les dépendances Python et le navigateur de rendu. Une vérification par 24 h, sans te ralentir ; Claude te dit au démarrage suivant ce qui a changé (redémarre Claude Code pour charger les nouveaux skills). Journal : `~/.video-toolbox/maj.log`.
- **Tout le monde sur la même version** : le plugin est construit et testé sur la dernière CLI HyperFrames. Si une option manque, c'est que ta copie n'est pas encore à jour : `/video-update` force la mise à jour tout de suite.
- **Couper l'automatique** : écris `mise_a_jour_auto: non` dans `~/.video-toolbox/MEMORY.md` (ou `VIDEO_TOOLBOX_AUTO_UPDATE=0`) ; `/video-update` reste disponible à la main.
- **Le dépôt** : chaque lundi, une GitHub Action récupère les dernières versions des skills officiels et ouvre une pull request.
</details>

<details>
<summary><b>🛠️ Installation manuelle</b></summary>

```bash
claude plugin marketplace add ohvignas/claude-video-toolbox
claude plugin install video-toolbox@video-toolbox
```
Au premier lancement, les dépendances s'installent seules en arrière-plan, **toujours en dernière version** (HyperFrames compris ; journal : `~/.video-toolbox/setup.log`), puis se mettent à jour seules chaque jour. Prérequis par système : [`PREREQUIS.md`](PREREQUIS.md). Ensuite : `/video-start`.
</details>

<details>
<summary><b>👩‍💻 Pour contribuer</b></summary>

- La logique du plugin en une page : [`CLAUDE.md`](CLAUDE.md)
- Les agents (réalisateur, relecteur) : [`AGENTS.md`](AGENTS.md)
- Le vocabulaire métier donné aux juges : [`skills/metier-video/SKILL.md`](skills/metier-video/SKILL.md), la grille : [`skills/persona-review/grille-pro.md`](skills/persona-review/grille-pro.md)
- La stack et ses sources de mise à jour : [`stack.json`](stack.json)
- Les étapes d'installation suivies par Claude : [`INSTALL.md`](INSTALL.md)
</details>

<a id="confidentialite"></a>

<details>
<summary><b>📜 Licences et confidentialité</b></summary>

Le plugin est sous licence MIT. Les skills tiers sont copiés avec leur licence d'origine : voir [`THIRD_PARTY.md`](THIRD_PARTY.md). mcp-for-blender (GPL-3.0) n'est pas copié : il est lancé depuis sa source, chez l'utilisateur.

**Confidentialité.** Le plugin n'envoie rien de lui-même : pas de télémétrie (HyperFrames est lancé avec `HYPERFRAMES_NO_TELEMETRY=1`). Ta mémoire et tes projets restent sur ton ordinateur, et les clés dans le trousseau du système. Les connecteurs (ElevenLabs, HeyGen, OpenRouter, Higgsfield, treg) reçoivent seulement ce que tu leur demandes de traiter, selon leur propre politique de confidentialité. `/video-inspire` et `/video-review` envoient la vidéo (copie allégée) et ses planches à une seule IA, seulement quand tu les lances : OpenAI (par ton compte Codex) ou Gemini via OpenRouter.
</details>
