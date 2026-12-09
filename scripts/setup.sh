#!/usr/bin/env bash
# Installation video-toolbox : dépendances locales. Les comptes se branchent ensuite via /mcp, les clés éventuelles via /video-keys.
set -uo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
ok(){ printf '  OK  %s\n' "$1"; }; ko(){ printf '  --  %s\n' "$1"; }
echo "== Outils système"
command -v ffmpeg >/dev/null && ok ffmpeg || ko "ffmpeg : brew install ffmpeg | winget install ffmpeg | apt install ffmpeg"
if command -v node >/dev/null; then v=$(node -p 'process.versions.node'); [ "$(printf '%s\n22.19.0\n' "$v" | sort -V | head -1)" = "22.19.0" ] && ok "node $v (HyperFrames)" || ko "node $v : HyperFrames demande 22.19+"; else ko "node 22.19+ : https://nodejs.org"; fi
command -v uv >/dev/null && ok "uv (connecteur Blender)" || ko "uv : brew install uv  (ou: curl -LsSf https://astral.sh/uv/install.sh | sh)"
echo "== Python (environnement isolé, ton Python n'est pas modifié)"
VT="${VIDEO_TOOLBOX_HOME:-$HOME/.video-toolbox}"; mkdir -p "$VT"
if command -v uv >/dev/null; then
  [ -x "$VT/venv/bin/python" ] || uv venv -q --python 3.11 "$VT/venv"
  uv pip install -q --python "$VT/venv/bin/python" -U -r "$D/../requirements.txt" && ok "dépendances Python ($VT/venv)" || ko "dépendances Python"
else
  [ -x "$VT/venv/bin/python" ] || python3 -m venv "$VT/venv"
  "$VT/venv/bin/python" -m pip install -q -U -r "$D/../requirements.txt" && ok "dépendances Python ($VT/venv)" || ko "dépendances Python"
fi
echo "== HyperFrames (plugin officiel HeyGen, mis à jour par HeyGen)"
if command -v claude >/dev/null; then
  claude plugin marketplace add heygen-com/hyperframes >/dev/null 2>&1
  if claude plugin list 2>/dev/null | grep -q "hyperframes@hyperframes"; then
    claude plugin update hyperframes@hyperframes >/dev/null 2>&1; ok "plugin HyperFrames (à jour)"
  else
    claude plugin install hyperframes@hyperframes >/dev/null 2>&1 && ok "plugin HyperFrames installé (redémarre Claude Code)" || ko "plugin HyperFrames : claude plugin install hyperframes@hyperframes"
  fi
else ko "CLI claude introuvable : dans Claude Code tape /plugin marketplace add heygen-com/hyperframes puis /plugin install hyperframes@hyperframes"; fi
npx -y hyperframes@latest --version >/dev/null 2>&1 && ok "HyperFrames CLI" || ko "HyperFrames CLI (npx hyperframes@latest --version)"
echo "   téléchargement du navigateur de rendu (~150 Mo, 1 à 3 min la première fois)..."
npx -y hyperframes@latest browser ensure >/dev/null 2>&1 && ok "navigateur de rendu" || ko "navigateur de rendu : npx hyperframes browser ensure"
date +%F > "$VT/last_update"
echo
echo "Ensuite, dans Claude Code :"
echo "  /mcp            → Authenticate sur elevenlabs, heygen, openrouter, treg (et higgsfield si tu as un compte)"
echo "  /video-setup    → remplir ta mémoire (5 min)"
echo "  /video-keys     → seulement si un script te demande une clé"
