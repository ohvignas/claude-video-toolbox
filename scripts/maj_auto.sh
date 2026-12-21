#!/usr/bin/env bash
# Mise à jour automatique de toute la stack : lancée en arrière-plan au démarrage de Claude Code (ou Codex)
# par memory_init.py, au plus une fois par 24 h. Rien à faire pour l'utilisateur.
#   - plugin video-toolbox (dernière version publiée)
#   - plugin HyperFrames officiel de HeyGen = la CLI HyperFrames : le lanceur scripts/hf exécute la version du plugin
#     installé, donc mettre le plugin à jour = passer à la dernière CLI
#   - dépendances Python, navigateur de rendu (setup.sh)
# Résultat : ~/.video-toolbox/maj.json (versions avant/après) et maj.log. Le démarrage suivant dit ce qui a changé.
# Couper : VIDEO_TOOLBOX_AUTO_UPDATE=0, ou « mise_a_jour_auto: non » dans ~/.video-toolbox/MEMORY.md.
#   maj_auto.sh           si la dernière vérification a plus de 24 h
#   maj_auto.sh --force   tout de suite
set -uo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
VT="${VIDEO_TOOLBOX_HOME:-$HOME/.video-toolbox}"; mkdir -p "$VT"
ETAT="$VT/maj.json"; LOCK="$VT/maj.running"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1

[ "${VIDEO_TOOLBOX_AUTO_UPDATE:-1}" = "0" ] && exit 0
grep -qiE '^mise_a_jour_auto:\s*(non|no|off|0)' "$VT/MEMORY.md" 2>/dev/null && exit 0
if [ "${1:-}" != "--force" ] && [ -f "$ETAT" ]; then
  # au plus une fois par 24 h
  [ -n "$(find "$ETAT" -mtime -1 2>/dev/null)" ] && exit 0
fi
if [ -f "$LOCK" ] && [ -n "$(find "$LOCK" -mmin -60 2>/dev/null)" ]; then exit 0; fi
date +%s > "$LOCK"; trap 'rm -f "$LOCK"' EXIT

# version la plus haute d'un plugin dans le cache de Claude Code et de Codex
ver(){ ls -d "$HOME/.claude/plugins/cache/$1/$2"/*/ "${CODEX_HOME:-$HOME/.codex}/plugins/cache/$1/$2"/*/ 2>/dev/null \
  | xargs -n1 basename 2>/dev/null | grep -E '^[0-9]+\.[0-9]+' | sort -V | tail -1; }
HF_AVANT="$(ver hyperframes hyperframes)"; VT_AVANT="$(ver video-toolbox video-toolbox)"
NPM_DERNIERE="$(npm view hyperframes version 2>/dev/null | tail -1)"

echo "== $(date '+%F %T') mise à jour automatique"
echo "HyperFrames installé : ${HF_AVANT:-aucun} ; dernière publiée : ${NPM_DERNIERE:-inconnue}"
if command -v claude >/dev/null && [ -z "${CODEX_THREAD_ID:-}" ]; then
  claude plugin marketplace update video-toolbox >/dev/null 2>&1
  claude plugin update video-toolbox@video-toolbox 2>&1 | tail -1
  # marketplace d'abord (sinon `plugin update` compare avec un catalogue périmé), puis le plugin = la CLI
  claude plugin marketplace update hyperframes 2>&1 | grep -v "LFS" | tail -1
  claude plugin update hyperframes@hyperframes 2>&1 | tail -1
fi
if command -v codex >/dev/null && { [ -n "${CODEX_THREAD_ID:-}" ] || ! command -v claude >/dev/null; }; then
  codex plugin marketplace upgrade video-toolbox >/dev/null 2>&1
  codex plugin marketplace upgrade hyperframes >/dev/null 2>&1
fi
# setup.sh : plugin HyperFrames (update/install), CLI @latest, dépendances Python, navigateur de rendu, bilan
bash "$D/setup.sh" 2>&1
HF_APRES="$(ver hyperframes hyperframes)"; VT_APRES="$(ver video-toolbox video-toolbox)"

# l'aide de `hf render` est en cache par version : rien à vider, la nouvelle version a sa propre entrée
python3 - "$ETAT" "$HF_AVANT" "$HF_APRES" "$VT_AVANT" "$VT_APRES" "$NPM_DERNIERE" <<'PY'
import json, sys, datetime
f, ha, hp, va, vp, npm = sys.argv[1:]
json.dump({"date": datetime.datetime.now().isoformat(timespec="seconds"),
           "hyperframes": {"avant": ha, "apres": hp, "derniere_publiee": npm},
           "video_toolbox": {"avant": va, "apres": vp},
           "change": ha != hp or va != vp, "annonce": False}, open(f, "w"), ensure_ascii=False, indent=1)
PY
echo "HyperFrames : ${HF_AVANT:-aucun} → ${HF_APRES:-aucun} ; video-toolbox : ${VT_AVANT:-?} → ${VT_APRES:-?}"
if [ -n "$NPM_DERNIERE" ] && [ -n "$HF_APRES" ] && [ "$HF_APRES" != "$NPM_DERNIERE" ]; then
  echo "note : le plugin HyperFrames ($HF_APRES) n'a pas encore la dernière CLI publiée ($NPM_DERNIERE) : HeyGen publie le plugin peu après, nouvel essai dans 24 h."
fi
