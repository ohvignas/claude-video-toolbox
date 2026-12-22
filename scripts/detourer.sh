#!/usr/bin/env bash
# detourer.sh <video|image> <sortie.webm|sortie.png> : isole le sujet, fond transparent.
# Mac : Vision d'Apple (personnes, rien à installer). Ailleurs, ou avec REMBG=1 (objets) : rembg.
set -e; R="$(cd "$(dirname "$0")" && pwd)"; [ $# -eq 2 ] || { sed -n 2,3p "$0"; exit 2; }
D=$(mktemp -d); mkdir "$D/in" "$D/out" "$D/mc"; trap 'rm -rf "$D"' EXIT
IPS=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$1" | tr -d ,)
case "$2" in *.png) ffmpeg -v error -i "$1" -frames:v 1 -q:v 1 "$D/in/0001.jpg";; *) ffmpeg -v error -i "$1" -q:v 2 "$D/in/%04d.jpg";; esac
if [ -z "$REMBG" ] && [ "$(uname)" = Darwin ] && command -v swiftc >/dev/null; then
  swiftc -O -module-cache-path "$D/mc" "$R/detoure.swift" -o "$D/seg" 2>"$D/log" || { cat "$D/log"; exit 1; }; "$D/seg" "$D/in" "$D/out"; M='[1]format=gray,gblur=sigma=.8[m];[0][m]alphamerge'
else "$R/run" cutout.py "$D/in" "$D/out"; M='[1]alphaextract,gblur=sigma=.8[m];[0][m]alphamerge'; fi
case "$2" in
*.png) ffmpeg -v error -y -i "$D/in/0001.jpg" -i "$D/out/0001.png" -filter_complex "$M" -frames:v 1 "$2";;
*) ffmpeg -v error -y -framerate "$IPS" -i "$D/in/%04d.jpg" -framerate "$IPS" -i "$D/out/%04d.png" -filter_complex "$M,format=yuva420p" -c:v libvpx-vp9 -crf 20 -b:v 0 -deadline realtime -cpu-used 5 -row-mt 1 -auto-alt-ref 0 -g 15 "$2";;
esac; echo "détouré → $2"
