#!/usr/bin/env bash
# Installation video-toolbox. Sans option : dépendances locales (Python isolé, HyperFrames, navigateur de rendu).
#   setup.sh --outils   installe d'abord les outils système manquants (brew, winget, uv), sans jamais demander de mot de passe :
#                       ce qui exige sudo est affiché, à lancer par l'utilisateur.
# Liste des prérequis : dependances.json (PREREQUIS.md). Comptes, clés et mémoire : /video-start.
set -uo pipefail
export PYTHONUTF8=1
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/.."
VT="${VIDEO_TOOLBOX_HOME:-$HOME/.video-toolbox}"; mkdir -p "$VT"
OUTILS=0; [ "${1:-}" = "--outils" ] && OUTILS=1
ok(){ printf '  OK  %s\n' "$1"; }; ko(){ printf '  --  %s\n' "$1"; }
case "$(uname -s)" in Darwin) OS=mac;; MINGW*|MSYS*|CYGWIN*) OS=windows;; *) OS=linux;; esac
export PATH="$HOME/.local/bin:$PATH"; [ "$OS" = mac ] && export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node_ok(){ command -v node >/dev/null && node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=19)?0:1)'; }

echo "== Outils système ($OS)"
manque=(); for t in git ffmpeg uv; do command -v "$t" >/dev/null || manque+=("$t"); done; node_ok || manque+=(node)
if [ "$OUTILS" = 1 ] && [ ${#manque[@]} -gt 0 ]; then
  for t in "${manque[@]}"; do
    case "$OS:$t" in
      mac:git) echo "   git : lance « xcode-select --install » (fenêtre macOS à valider)";;
      mac:*) if command -v brew >/dev/null; then echo "   installation de $t (brew)..."; brew install "$t" >/dev/null 2>&1 || brew upgrade "$t" >/dev/null 2>&1; else echo "   $t : installe d'abord Homebrew (https://brew.sh, demande ton mot de passe)"; fi;;
      windows:*) case "$t" in git) id=Git.Git;; ffmpeg) id=Gyan.FFmpeg;; node) id=OpenJS.NodeJS.LTS;; uv) id=astral-sh.uv;; esac
        echo "   installation de $t (winget)..."; winget install -e --id "$id" --accept-source-agreements --accept-package-agreements >/dev/null 2>&1;;
      linux:uv) echo "   installation de uv..."; curl -LsSf https://astral.sh/uv/install.sh | sh >/dev/null 2>&1;;
      linux:git|linux:ffmpeg) if sudo -n true 2>/dev/null; then echo "   installation de $t (apt)..."; sudo -n apt-get install -y "$t" >/dev/null 2>&1; else echo "   à lancer toi-même : sudo apt install -y $t"; fi;;
      linux:node) echo "   à lancer toi-même : curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs";;
    esac
  done
  hash -r
fi
for t in git ffmpeg uv; do command -v "$t" >/dev/null && ok "$t" || ko "$t absent : commande dans PREREQUIS.md"; done
if node_ok; then ok "node $(node -p process.versions.node)"; else ko "node 22.19+ absent ou trop vieux : commande dans PREREQUIS.md"; fi
[ "$OS" = windows ] && [ ${#manque[@]} -gt 0 ] && [ "$OUTILS" = 1 ] && echo "   Windows : si un outil vient d'être installé mais reste absent, ferme et rouvre Claude Code, puis relance."

echo "== Python (environnement isolé, ton Python n'est pas modifié)"
vpy(){ if [ -x "$VT/venv/bin/python" ]; then echo "$VT/venv/bin/python"; elif [ -x "$VT/venv/Scripts/python.exe" ]; then echo "$VT/venv/Scripts/python.exe"; fi; }
if command -v uv >/dev/null; then
  [ -n "$(vpy)" ] || uv venv -q --python 3.11 "$VT/venv"
  uv pip install -q --python "$(vpy)" -U -r "$R/requirements.txt" && ok "dépendances Python ($VT/venv)" || ko "dépendances Python"
else
  [ -n "$(vpy)" ] || python3 -m venv "$VT/venv"
  "$(vpy)" -m pip install -q -U -r "$R/requirements.txt" && ok "dépendances Python ($VT/venv)" || ko "dépendances Python"
fi

echo "== HyperFrames (plugin officiel HeyGen, mis à jour par HeyGen)"
if { [ -n "${CODEX_THREAD_ID:-}" ] || ! command -v claude >/dev/null; } && command -v codex >/dev/null; then
  codex plugin marketplace add heygen-com/hyperframes --sparse .agents --sparse .codex-plugin --sparse skills --sparse assets >/dev/null 2>&1
  codex plugin add hyperframes@hyperframes >/dev/null 2>&1 && ok "plugin HyperFrames pour Codex" || ko "plugin HyperFrames : codex plugin add hyperframes@hyperframes"
elif command -v claude >/dev/null; then
  claude plugin marketplace add heygen-com/hyperframes >/dev/null 2>&1
  if claude plugin list 2>/dev/null | grep -q "hyperframes@hyperframes"; then
    claude plugin update hyperframes@hyperframes >/dev/null 2>&1; ok "plugin HyperFrames (à jour)"
  else
    claude plugin install hyperframes@hyperframes >/dev/null 2>&1 && ok "plugin HyperFrames installé (redémarre Claude Code)" || ko "plugin HyperFrames : claude plugin install hyperframes@hyperframes"
  fi
else ko "CLI claude introuvable : dans Claude Code tape /plugin marketplace add heygen-com/hyperframes puis /plugin install hyperframes@hyperframes"; fi
if node_ok; then
  npx -y hyperframes@latest --version >/dev/null 2>&1 && ok "HyperFrames CLI" || ko "HyperFrames CLI (npx hyperframes@latest --version)"
  echo "   téléchargement du navigateur de rendu (~150 Mo, 1 à 3 min la première fois)..."
  npx -y hyperframes@latest browser ensure >/dev/null 2>&1 && ok "navigateur de rendu" || ko "navigateur de rendu : npx hyperframes browser ensure"
else ko "HyperFrames CLI et navigateur de rendu : node d'abord"; fi
date +%F > "$VT/last_update"
echo; echo "== Bilan"
bash "$D/run" doctor.py
