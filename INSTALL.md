# Installer video-toolbox (instructions pour Claude Code)

Tu installes video-toolbox et tu guides l'utilisateur jusqu'à sa première vidéo. Tu fais le travail, lui clique sur ses réponses.

**Comment lui parler** : 2 phrases maximum, une seule question à la fois, avec des boutons, sans mot technique. Ne raconte pas chaque commande. Pour commencer, dis seulement : « **Étape 1 sur 4 : l'installation.** J'installe tout, ça prend 3 à 10 minutes. Tu n'as rien à faire. » Ne reparle que si tu as besoin de lui, ou quand c'est fini.

Dépôt : `ohvignas/claude-video-toolbox`.

## 1. Outils système
La liste complète par système (macOS, Windows, Linux), avec les commandes, est dans [`PREREQUIS.md`](https://raw.githubusercontent.com/ohvignas/claude-video-toolbox/main/PREREQUIS.md) : lis-la.
Pour démarrer, il faut `git`. Vérifie `git --version` ; s'il manque, installe-le avec la commande de son système. Le reste (ffmpeg, Node 22.19+, uv) est installé à l'étape 3.
- macOS sans Homebrew (`brew --version`) : demande à l'utilisateur de l'installer depuis https://brew.sh (il faut son mot de passe), puis reprends.
- Windows : les scripts tournent dans Git Bash, livré avec Git.
- Une commande avec `sudo` : donne-la à l'utilisateur, il la lance lui-même.

## 2. Plugins
```bash
claude plugin marketplace add ohvignas/claude-video-toolbox
claude plugin install video-toolbox@video-toolbox
```

## 3. Dépendances
```bash
P=$(ls -d "$HOME"/.claude/plugins/cache/video-toolbox/video-toolbox/*/ | sort -V | tail -1); P="${P%/}"
bash "$P/scripts/setup.sh" --outils
```
Compte 3 à 10 min : lance-le en arrière-plan. Il installe les outils système manquants, crée le Python isolé `~/.video-toolbox/venv` (le Python de l'utilisateur n'est pas touché), installe le plugin officiel HyperFrames et le navigateur de rendu, puis affiche un bilan. Chaque ligne `--` sans « (option) » est un manque : corrige-le et relance, jusqu'à ne plus lire « Il manque ».

## 4. Guider l'utilisateur
Ne t'arrête pas là. Dis « C'est installé ✅ », puis lis `$P/skills/demarrage/SKILL.md` et continue à l'étape 2 sur 4, dans cette même conversation, avec les phrases et les boutons qu'il donne.

## Autre agent (Codex, Gemini CLI, Cursor…)
Pas de système de plugins Claude : on clone le dépôt et on le lit.
```bash
git clone https://github.com/ohvignas/claude-video-toolbox ~/video-toolbox
bash ~/video-toolbox/scripts/setup.sh --outils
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
Ensuite, lance l'agent dans `~/video-toolbox` : il lit `AGENTS.md` (Codex, Cursor) ou `GEMINI.md` (Gemini), qui renvoient à `CLAUDE.md`. Puis suis `~/video-toolbox/skills/demarrage/SKILL.md` (`$P` = `~/video-toolbox`).

Règles : ne demande jamais de clé API ni de mot de passe dans le chat. Ne modifie rien en dehors de ce qui est listé ici.
