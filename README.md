<p align="center">
  <img src="assets/readme/hero.jpg" alt="video-toolbox : toute la salle de montage vidéo dans Claude Code" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Claude_Code-plugin-D97757" alt="Plugin Claude Code">
  <img src="https://img.shields.io/badge/licence-MIT-2ea44f" alt="Licence MIT">
  <img src="https://img.shields.io/badge/gratuit-open_source-blue" alt="Gratuit et open source">
  <img src="https://img.shields.io/badge/moteur-HyperFrames-FF5E3A" alt="Moteur HyperFrames">
</p>

<p align="center"><b>Tu décris ta vidéo en français. Claude la crée, la monte, la contrôle et la publie.</b><br>
Pas de Premiere, pas d'After Effects, pas de clé à taper dans un terminal.</p>

---

## 🚀 Installer en 1 prompt

Ouvre Claude Code et colle :

```
Installe video-toolbox pour moi : lis https://raw.githubusercontent.com/ohvignas/claude-video-toolbox/main/INSTALL.md et suis chaque étape.
```

Claude installe tout seul ce qui manque (ffmpeg, Node, uv), le plugin, le plugin officiel HyperFrames et un Python isolé. **Ton Python et tes logiciels ne sont pas touchés.**

Ensuite : redémarre Claude Code → tape `/mcp` pour brancher tes comptes → tape `/video-setup`. C'est prêt.

**Pas encore de compte ?** [ElevenLabs](https://try.elevenlabs.io/qjpi2lbnpyvn) (voix, musique) · [HeyGen](https://www.heygen.com/?sid=rewardful&utm_content=creator&utm_medium=affiliatebase&via=antoine-vigneau) (avatar) · [Higgsfield](https://higgsfield.ai?fpr=antoine-202303) (plans vidéo, optionnel) · [treg](https://treg.to/?ref=contact-xkfkg) (publication, données) · [OpenRouter](https://openrouter.ai) (vidéo, voix, musique à l'usage).
<sub>Les liens ElevenLabs, HeyGen, Higgsfield et treg sont des liens de parrainage : ils soutiennent le projet, sans surcoût pour toi.</sub>

---

## 🧭 Comment ça se passe

<p align="center"><img src="assets/readme/parcours.jpg" alt="Le parcours en 6 étapes : tu décris, style, brief et horloge, montage HyperFrames, contrôle chiffré, export et publication" width="100%"></p>

Une seule fois au départ : installer, brancher tes comptes (`/mcp`), remplir ta mémoire (`/video-setup`). Ensuite, à chaque vidéo, ces 6 étapes.

### Exemple : une pub de 20 s en vertical

| Tu tapes | Claude fait | Tu obtiens |
|---|---|---|
| `/video-generate pub 20 s pour mon café, vertical` | applique le style « Café Lumière », écrit le script et la liste des plans, te montre 5 modèles IA avec **prix et classement** | tu choisis le modèle |
| *« ok, le 2e »* | génère les plans, la voix, la musique, monte tout avec titres animés | un premier rendu |
| *« le logo plus gros, coupe à 18 s »* | corrige | la version 2 |
| `/video-qa` | un relecteur indépendant mesure tout : images figées, mouvement, son | un tableau ✅ / ❌ chiffré |
| `/video-review --prix 10000` | un client exigeant regarde **chaque image**, puis un panel pro IA (Gemini voit la vidéo entière **avec le son** : client, chef monteur, réalisateur, social media) note 17 critères /10 avec preuve ; la vidéo est corrigée et revue | 8/10 minimum partout, et « oui, je paie ce prix » |
| `/video-export vertical` | encode au bon format, volume à −14 LUFS | `pub-cafe_9x16.mp4` |
| `/video-publish tiktok instagram` | prépare titres et descriptions, attend ton **oui** pour chaque réseau | les liens publiés |

---

## 🎬 3 démos en 1 prompt

Copie un prompt, colle-le dans ton agent, regarde-le faire chaque étape.

<p align="center">
  <img src="examples/rendus/01-saas-motion/demo.gif" alt="Démo Orbit : motion design SaaS monté avec les presets" width="49%">
  <img src="examples/rendus/02-institutionnel/demo.gif" alt="Démo Helio Énergie : film institutionnel avec plans IA et presets" width="49%">
</p>
<p align="center">
  <img src="examples/rendus/03-short-avatar/demo.gif" alt="Démo short 9:16 avec avatar HeyGen et presets" width="220">
</p>

| Démo | Format | Ce que ça montre | Coût typique |
|---|---|---|---|
| [SaaS IA en motion design](examples/01-saas-motion.md) | 20 s · 16:9 | 100 % motion design : 11 presets, voix, QA | 0 à 0,50 € |
| [Film institutionnel](examples/02-institutionnel.md) | 58 s · 16:9 | plans vidéo IA (OpenRouter) + 15 presets : titres, bandeaux, chiffres, 3D | 2 à 8 € |
| [Short avec ton clone HeyGen](examples/03-short-avatar-actu-ia.md) | 30 s · 9:16 | veille IA sourcée, avatar, 12 presets, sous-titres mot à mot | crédits HeyGen |

Les 3 démos sont montées avec la bibliothèque de presets et le style de chaque client (`orbit`, `helio`, `ma-chaine`), puis passées en revue client `/video-review --prix 10000` : un client exigeant regarde chaque image, note 10 critères /10 avec preuve, et la vidéo est corrigée jusqu'à **8/10 partout** et « oui, je paie 10 000 € » (Orbit 4 → 8, Helio 5 → 8, short 4 → 8 ; tableaux dans chaque `DEMO.md`).

Avant chaque génération, l'agent te demande tes abonnements (ElevenLabs, HeyGen, Higgsfield, OpenRouter…), te montre les modèles avec leurs prix, et c'est toi qui choisis. Ça marche avec Claude Code, et aussi avec Codex, Gemini CLI ou Cursor ([INSTALL.md](INSTALL.md#autre-agent-codex-gemini-cli-cursor)).

## 🎨 Un style guide par client

<p align="center"><img src="assets/readme/styles.jpg" alt="Un même titre rendu dans les 3 styles livrés : defaut (sombre, rose et violet), clair (crème, ombres franches), minimal (blanc, lignes fines)" width="100%"></p>

- **Chaque vidéo utilise un style.** 3 styles sont livrés : `defaut` (sombre, rose et violet, utilisé quand tu n'as rien précisé), `clair` et `minimal`. Pour une marque, Claude crée le sien avec toi (`/video-style`) : à partir de ton logo, de ton site, de Figma, d'une vidéo de référence, ou de 3 questions.
- **Tu donnes un logo, une police, un jingle ?** Claude le range seul dans le style et te propose la palette tirée du logo.
- **Tout suit le style** : couleurs et polices de HyperFrames, logo, mouvement, sous-titres, voix, musique, prompts de génération, ton des textes.
- **Vérifié par des mesures** : contraste du texte et part de l'image hors palette (PASS sous 3 %), avec les couleurs fautives nommées.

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

## 🧰 Un outil par métier

```mermaid
flowchart LR
    T([🙂 Toi]) -->|tu décris| C[Claude Code<br/>+ video-toolbox]
    C --> CR[🎬 Créer, animer, monter<br/>HyperFrames]
    C --> GE[✨ Générer des plans<br/>OpenRouter · Higgsfield · HeyGen]
    C --> SO[🎙️ Voix, musique<br/>ElevenLabs]
    C --> DE[✂️ Dérush, sous-titres<br/>auto-editor · Whisper]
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
| 📏 Contrôle qualité | motion-qa + `hyperframes check` | inclus |
| 📤 Publier | **treg** (YouTube, TikTok, Instagram, Facebook, LinkedIn) | ton compte |

« Ton compte » = tu cliques **Authenticate** dans `/mcp`, comme « Se connecter avec Google ». Aucune clé à copier.

---

## ⌨️ Les 13 commandes

| Commande | À quoi ça sert |
|---|---|
| `/video-setup` | remplir ta mémoire en 5 min (style, charte, formats, budget) |
| `/video-style` | créer, compléter ou choisir le style guide d'un client |
| `/video-new` | créer une vidéo ou un motion design |
| `/video-edit` | monter tes rushes |
| `/video-generate` | créer une vidéo sans tournage, avec l'IA |
| `/video-models` | voir les meilleurs modèles IA du moment, avec prix et classement |
| `/video-qa` | contrôler la vidéo avec des mesures |
| `/video-inspire` | colle un lien (YouTube, Instagram, X, TikTok, Facebook…) ou une vidéo : analyse pro image par image + Gemini, et la recette pour faire pareil |
| `/video-review` | revue client image par image + panel pro IA (vidéo entière avec le son), notée /10, corrigée jusqu'à 8/10 et au prix visé |
| `/video-export` | exporter pour YouTube, vertical, X, GIF ou master |
| `/video-publish` | publier sur les réseaux |
| `/video-keys` | ranger une clé dans le trousseau (rarement utile) |
| `/video-update` | tout mettre à jour (proposé seul après 14 jours) |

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

Les connecteurs n'ont pas besoin de clé. Pour les rares scripts qui en demandent une, `/video-keys` ouvre une page locale. La clé part directement dans le trousseau du système (Trousseau macOS, Gestionnaire d'identification Windows, trousseau Linux). Elle n'est jamais écrite dans un fichier ni réaffichée. La page n'écoute que sur ton ordinateur (127.0.0.1), elle est protégée par un jeton unique et se ferme seule après 15 min.
</details>

<details>
<summary><b>🔄 Les mises à jour</b></summary>

- **Toi** : `/video-update` met à jour le plugin, HyperFrames, les dépendances et le classement des modèles. Claude te le propose seul après 14 jours.
- **Le dépôt** : chaque lundi, une GitHub Action récupère les dernières versions des skills officiels et ouvre une pull request.
</details>

<details>
<summary><b>🛠️ Installation manuelle</b></summary>

```bash
claude plugin marketplace add ohvignas/claude-video-toolbox
claude plugin install video-toolbox@video-toolbox
```
Au premier lancement, les dépendances s'installent seules en arrière-plan (journal : `~/.video-toolbox/setup.log`). Prérequis : `ffmpeg`, `node` 22.19+, `uv`.
</details>

<details>
<summary><b>👩‍💻 Pour contribuer</b></summary>

- La logique du plugin en une page : [`CLAUDE.md`](CLAUDE.md)
- Les agents (réalisateur, relecteur) : [`AGENTS.md`](AGENTS.md)
- La stack et ses sources de mise à jour : [`stack.json`](stack.json)
- Les étapes d'installation suivies par Claude : [`INSTALL.md`](INSTALL.md)
</details>

<details>
<summary><b>📜 Licences et confidentialité</b></summary>

Le plugin est sous licence MIT. Les skills tiers sont copiés avec leur licence d'origine : voir [`THIRD_PARTY.md`](THIRD_PARTY.md). mcp-for-blender (GPL-3.0) n'est pas copié : il est lancé depuis sa source, chez l'utilisateur.

**Confidentialité.** Le plugin n'envoie rien de lui-même : pas de télémétrie (HyperFrames est lancé avec `HYPERFRAMES_NO_TELEMETRY=1`). Ta mémoire et tes projets restent sur ton ordinateur, et les clés dans le trousseau du système. Les connecteurs (ElevenLabs, HeyGen, OpenRouter, Higgsfield, treg) reçoivent seulement ce que tu leur demandes de traiter, selon leur propre politique de confidentialité.
</details>
