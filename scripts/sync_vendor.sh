#!/usr/bin/env bash
# Récupère les skills officiels (licences permissives) dans skills/<outil>-<skill>/ + licence + source.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; TMP="$(mktemp -d "${TMPDIR:-/tmp}/vt.XXXX")"; trap 'rm -rf "$TMP"' EXIT
: > "$ROOT/THIRD_PARTY.md.tmp"
grab() { # repo prefix licence glob...
  local repo=$1 prefix=$2 lic=$3; shift 3
  GIT_LFS_SKIP_SMUDGE=1 git clone -q --depth 1 "https://github.com/$repo" "$TMP/$prefix"
  local sha; sha=$(git -C "$TMP/$prefix" rev-parse --short HEAD)
  for pat in "$@"; do for d in $TMP/$prefix/$pat; do
    [ -f "$d/SKILL.md" ] || continue
    local n; n=$(basename "$d"); [ "$pat" = "." ] && n=$prefix
    local dest="$ROOT/skills/$prefix-${n#$prefix-}"; [ "${n#$prefix-}" = "$prefix" ] && dest="$ROOT/skills/$prefix"
    rm -rf "$dest"; mkdir -p "$dest"; rsync -a --exclude .git --exclude .github --exclude '*.mp4' --exclude '*.mov' --exclude tests --exclude static --exclude poster.html --exclude 'skills/' "$d/" "$dest/"
    for L in LICENSE LICENSE.md LICENSE.txt; do [ -f "$TMP/$prefix/$L" ] && cp "$TMP/$prefix/$L" "$dest/LICENSE.upstream"; done
    printf 'Source : https://github.com/%s @ %s (%s)\n' "$repo" "$sha" "$lic" > "$dest/SOURCE.md"
    echo "- \`skills/$(basename "$dest")\` ← $repo @ $sha — $lic" >> "$ROOT/THIRD_PARTY.md.tmp"
  done; done
}
# Stack : un outil par métier. N'ajouter ici que des skills d'outils de stack.json.
grab elevenlabs/skills        elevenlabs MIT        'dubbing' 'music' 'sound-effects' 'speech-to-text' 'text-to-speech' 'voice-changer' 'voice-isolator'
grab greensock/gsap-skills    gsap MIT              'skills/gsap-core' 'skills/gsap-timeline' 'skills/gsap-plugins' 'skills/gsap-utils' 'skills/gsap-performance'
grab EL4CTEO/blender-skills   blender MIT           'skills/blender-core' 'skills/blender-animation' 'skills/blender-character-rigging' 'skills/blender-clothing' 'skills/blender-export-pipelines' 'skills/blender-lighting-lookdev' 'skills/blender-pbr-materials' 'skills/blender-rendering' 'skills/blender-scene-setup' 'skills/blender-simulation' 'skills/blender-stylized-npr'
grab moritzkremb/claude-eyes  eyes MIT              'skills/eyes'
grab browser-use/video-use    video-use MIT         '.'
{ echo "# Composants tiers"; echo; echo "Skills copiés tels quels, licence d'origine dans chaque dossier (LICENSE.upstream). Mise à jour automatique chaque semaine (.github/workflows/sync-skills.yml) ou à la main : \`bash scripts/sync_vendor.sh\`."; echo; cat "$ROOT/THIRD_PARTY.md.tmp"; echo; echo "Non copiés : mcp-for-blender (GPL-3.0, lancé via uvx chez l'utilisateur). Connecteurs ElevenLabs, HeyGen, OpenRouter, Higgsfield : serveurs distants officiels."; echo
  echo "## Installé à côté (non copié)"; echo "- Plugin HyperFrames ← heygen-com/hyperframes (Apache-2.0), installé par \`scripts/setup.sh\` via \`claude plugin install hyperframes@hyperframes\`."; echo
  echo "## Code repris dans la bibliothèque de presets"; echo "- \`library/core.js\` : pictogrammes Lucide 0.460.0 ← lucide-icons/lucide (ISC, https://lucide.dev/license)"
  echo "- \`library/assets/hdri/studio_small_09_1k.hdr\` : HDRI studio_small_09 ← Poly Haven (CC0, https://polyhaven.com/a/studio_small_09)"; echo; echo "## Méthode adaptée"; echo "- \`skills/persona-review\`, \`agents/video-persona.md\`, \`agents/video-critic.md\`, \`agents/video-scorer.md\` : boucle persona → test → critique → note /10 → correction, adaptée à la vidéo ← ohvignas/persona-loop @ 6a49ba4 (MIT, ILLITH SAS)"; } > "$ROOT/THIRD_PARTY.md"
rm "$ROOT/THIRD_PARTY.md.tmp"
