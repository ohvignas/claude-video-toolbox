# Prérequis de video-toolbox

> Fichier tiré de `dependances.json` par `scripts/doctor.py --md` : ne pas le modifier à la main.

Le prompt de départ du [README](README.md) installe tout ça. Cette page sert à vérifier ou à le faire toi-même. Prévois 6 Go libres et une connexion internet.

## Outils à installer

| Outil | À quoi ça sert | Obligatoire |
|---|---|---|
| git | installer et mettre à jour le plugin (et Git Bash sous Windows, qui lance les scripts) | oui |
| ffmpeg | encoder, mesurer et exporter les vidéos | oui |
| node 22.19.0+ | HyperFrames (création et rendu) et YouTube dans /video-inspire | oui |
| uv | Python isolé du plugin et connecteur Blender | oui |
| blender | 3D (logos, objets, scènes) | option |
| realesrgan-ncnn-vulkan | agrandir une image ou une vidéo | option |

### macOS

- Homebrew (https://brew.sh), pour installer le reste. Son installation demande ton mot de passe.

| Outil | Commande |
|---|---|
| git | `xcode-select --install` |
| ffmpeg | `brew install ffmpeg` |
| node | `brew install node` |
| uv | `brew install uv` |
| blender | `brew install --cask blender` |
| realesrgan-ncnn-vulkan | https://github.com/xinntao/Real-ESRGAN/releases |

### Windows 10/11

- winget, livré avec Windows 10/11 (« Programme d'installation d'application » dans le Microsoft Store).
- Après une installation winget, fermer puis rouvrir le terminal et Claude Code : sinon l'outil reste introuvable.

| Outil | Commande |
|---|---|
| git | `winget install -e --id Git.Git` |
| ffmpeg | `winget install -e --id Gyan.FFmpeg` |
| node | `winget install -e --id OpenJS.NodeJS.LTS` |
| uv | `winget install -e --id astral-sh.uv` |
| blender | `winget install -e --id BlenderFoundation.Blender` |
| realesrgan-ncnn-vulkan | https://github.com/xinntao/Real-ESRGAN/releases |

### Linux (Debian, Ubuntu)

- Navigateur de rendu : `sudo npx playwright install-deps chromium` installe les bibliothèques système de Chromium.
- Trousseau pour les clés : `sudo apt install -y gnome-keyring libsecret-1-0` (déjà présent sur un bureau GNOME).

| Outil | Commande |
|---|---|
| git | `sudo apt install -y git` |
| ffmpeg | `sudo apt install -y ffmpeg` |
| node | `curl -fsSL https://deb.nodesource.com/setup_22.x \| sudo -E bash - && sudo apt install -y nodejs` |
| uv | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| blender | `sudo snap install blender --classic` |
| realesrgan-ncnn-vulkan | https://github.com/xinntao/Real-ESRGAN/releases |

## Installé tout seul par `scripts/setup.sh`

- Le plugin officiel HyperFrames et son navigateur de rendu.
- Un Python isolé dans `~/.video-toolbox/venv` (ton Python n'est pas touché), avec :

| Module | À quoi ça sert |
|---|---|
| keyring | clés dans le trousseau du système |
| requests | revue et analyse par Gemini (option) |
| imageio | lire les vidéos |
| numpy | mesures |
| PIL | planches d'images |
| matplotlib | graphes de mouvement |
| librosa | tempo de la musique |
| faster_whisper | transcription et sous-titres |
| rembg | détourage |
| auto-editor | dérush |
| yt_dlp | récupérer une vidéo de référence |
| higgsfield_client | scripts Higgsfield |

Téléchargé seulement à la première utilisation :

- Modèle Whisper (sous-titres) : environ 0,5 Go
- Modèle rembg (détourage) : environ 0,2 Go

## Comptes (selon ce que tu veux faire)

Aucun compte n'est nécessaire pour le motion design. Connexion par compte, sans clé.

| Compte | À quoi ça sert | Utile pour |
|---|---|---|
| [OpenRouter](https://openrouter.ai) | plans vidéo et images IA | plans IA |
| [ElevenLabs](https://try.elevenlabs.io/qjpi2lbnpyvn) * | voix off, musique, bruitages | voix ou musique |
| [HeyGen](https://www.heygen.com/?sid=rewardful&utm_content=creator&utm_medium=affiliatebase&via=antoine-vigneau) * | avatar présentateur, traduction | avatar |
| [treg](https://treg.to/?ref=contact-xkfkg) * | publier sur les réseaux | publication |
| [Higgsfield](https://higgsfield.ai?fpr=antoine-202303) * | plans cinéma IA (offre payante) | option |

<sub>* Lien de parrainage de l'auteur, sans surcoût pour toi.</sub>

## Clés (page locale, `/video-keys`)

Rangées dans le trousseau du système, jamais dans un fichier ni dans le chat.

| Clé | À quoi ça sert | Conseillée |
|---|---|---|
| `OPENROUTER_API_KEY` | /video-review et /video-inspire quand Codex (GPT-6.3 Astra) n'est pas là | oui |
| `ELEVENLABS_API_KEY` | scripts qui appellent l'API directement | option |
| `HF_KEY` | script higgsfield_gen.py | option |

## Vérifier

```bash
scripts/run doctor.py
```
