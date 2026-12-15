# Installer video-toolbox (instructions pour Claude Code)

Tu installes le plugin video-toolbox pour l'utilisateur. Parle-lui simplement, une ligne par étape, et fais le travail toi-même.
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
Compte 3 à 10 min : lance-le en arrière-plan et dis à l'utilisateur ce qui se passe. Il installe les outils système manquants, crée le Python isolé `~/.video-toolbox/venv` (le Python de l'utilisateur n'est pas touché), installe le plugin officiel HyperFrames et le navigateur de rendu, puis affiche un bilan. Chaque ligne `--` sans « (option) » est un manque : corrige-le et relance, jusqu'à ne plus lire « Il manque ».

## 4. Configurer et lancer un premier projet
Ne t'arrête pas là. Lis `$P/skills/demarrage/SKILL.md` et suis-le avec l'utilisateur, dans cette même conversation : connecter ses comptes, ranger ses clés dans la page locale, se présenter, puis lui demander s'il veut faire un premier projet test.
À la toute fin, dis-lui de redémarrer Claude Code pour activer les commandes `/video-…` et les comptes ; `/video-start` reprend là où il s'est arrêté.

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
