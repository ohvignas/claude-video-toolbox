# Installer video-toolbox (instructions pour Claude Code)

Tu installes le plugin video-toolbox pour l'utilisateur. Parle-lui simplement, une ligne par étape, et fais le travail toi-même.
Dépôt : `ohvignas/claude-video-toolbox`.

## 1. Outils système
Vérifie `ffmpeg -version`, `node -v` (22.19 ou plus) et `uv --version`. Installe seulement ce qui manque, en disant ce que tu installes :
- macOS : `brew install ffmpeg node uv`. Sans Homebrew, demande à l'utilisateur de l'installer depuis https://brew.sh (il faut son mot de passe), puis reprends.
- Windows : `winget install Gyan.FFmpeg OpenJS.NodeJS.LTS astral-sh.uv`
- Linux : `sudo apt install ffmpeg` (ou équivalent), Node 22 via https://nodejs.org, uv via `curl -LsSf https://astral.sh/uv/install.sh | sh`
Si `node` est trop vieux, installe la version LTS de la même façon.

## 2. Plugins
```bash
claude plugin marketplace add ohvignas/claude-video-toolbox
claude plugin install video-toolbox@video-toolbox
```

## 3. Dépendances
```bash
P=$(claude plugin list --json | python3 -c "import json,sys;print([p['installPath'] for p in json.load(sys.stdin) if p['id']=='video-toolbox@video-toolbox'][0])")
bash "$P/scripts/setup.sh"
```
Il crée le Python isolé `~/.video-toolbox/venv` (le Python de l'utilisateur n'est pas touché), installe le plugin officiel HyperFrames et le navigateur de rendu. Lis sa sortie : chaque ligne `--` est un manque à corriger, puis relance le script.

## Autre agent (Codex, Gemini CLI, Cursor…)
Pas de système de plugins Claude : on clone le dépôt et on le lit.
```bash
git clone https://github.com/ohvignas/claude-video-toolbox ~/video-toolbox
bash ~/video-toolbox/scripts/setup.sh
```
Connecteurs (connexion par compte, aucune clé) : ajoute les serveurs MCP distants à ton agent.
| Nom | URL |
|---|---|
| openrouter | https://mcp.openrouter.ai/mcp |
| elevenlabs | https://api.elevenlabs.io/v1/mcp |
| heygen | https://mcp.heygen.com/mcp/v1/ |
| higgsfield | https://mcp.higgsfield.ai/mcp |
| treg | https://treg.to/mcp/ |
- Codex : `codex mcp add <nom> --url <url>`
- Gemini CLI : `gemini mcp add --transport http <nom> <url>`
- Autre : section MCP de sa configuration.
Si l'agent ne gère pas un connecteur : `~/video-toolbox/scripts/run keys_ui.py` ouvre la page locale des clés (trousseau du système).
Ensuite, lance l'agent dans `~/video-toolbox` : il lit `AGENTS.md` (Codex, Cursor) ou `GEMINI.md` (Gemini), qui renvoient à `CLAUDE.md`.

## 4. Fin
Dis à l'utilisateur, en 4 lignes :
1. Redémarre Claude Code.
2. Tape `/mcp` puis **Authenticate** sur ElevenLabs, HeyGen, OpenRouter et treg (et Higgsfield si tu as l'offre). Connexion avec ton compte, aucune clé à copier. Si ces connecteurs sont déjà branchés sur ton compte claude.ai (Réglages > Connecteurs), rien à faire : le plugin les utilise. Une connexion ne compte que pour les sessions ouvertes après.
Pas encore de compte ? Donne ces liens (ce sont des liens de parrainage de l'auteur, dis-le) : ElevenLabs https://try.elevenlabs.io/qjpi2lbnpyvn · HeyGen https://www.heygen.com/?sid=rewardful&utm_content=creator&utm_medium=affiliatebase&via=antoine-vigneau · Higgsfield https://higgsfield.ai?fpr=antoine-202303 · treg https://treg.to/?ref=contact-xkfkg · OpenRouter https://openrouter.ai
3. Tape `/video-setup` (5 min) pour que Claude connaisse ton style.
4. Ensuite : `/video-new`, `/video-edit` ou `/video-generate`, et décris ta vidéo.

Règles : ne demande jamais de clé API ni de mot de passe dans le chat. Ne modifie rien en dehors de ce qui est listé ici.
