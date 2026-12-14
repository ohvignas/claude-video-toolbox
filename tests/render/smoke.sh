#!/usr/bin/env bash
# Test de rendu de la bibliothèque dans HyperFrames, en 16:9 et 9:16 : fond-uni + un titre provisoire (titre-provisoire.js).
# Prépare tests/render/<format>/{assets,style} (copies non versionnées), puis hf check, hf render, ffprobe,
# et une image à mi-durée par format (à regarder : rien ne doit dépasser du cadre).
# Usage : tests/render/smoke.sh [style=defaut]   (sorties dans $TMPDIR : smoke-16x9.mp4, smoke-9x16-mid.png…)
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); STYLE=${1:-defaut}; OUT=${TMPDIR:-/tmp}
node "$ROOT/scripts/library.mjs" >/dev/null
for f in 16x9 9x16; do
  d="$HERE/$f"
  rm -rf "$d/assets" "$d/style"; mkdir -p "$d/assets" "$d/style"
  cp "$ROOT/library/dist/motion-lib.js" "$ROOT/library/motion.css" "$HERE/titre-provisoire.js" "$d/assets/"
  python3 "$ROOT/scripts/style.py" css "$STYLE" > "$d/style/style.css"
  python3 "$ROOT/scripts/style.py" js "$STYLE" > "$d/style/style.js"
  (cd "$d" && "$ROOT/scripts/hf" check && "$ROOT/scripts/hf" render --output "$OUT/smoke-$f.mp4")
  dur=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$OUT/smoke-$f.mp4")
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of compact "$OUT/smoke-$f.mp4"
  echo "$f : durée $dur s (attendu 6)"
  awk -v d="$dur" 'BEGIN { exit !(d > 5.9 && d < 6.1) }' || { echo "ÉCHEC $f : durée $dur s au lieu de 6"; exit 1; }
  ffmpeg -v error -y -ss 3 -i "$OUT/smoke-$f.mp4" -frames:v 1 "$OUT/smoke-$f-mid.png"
  echo "image à mi-durée : $OUT/smoke-$f-mid.png"
done
