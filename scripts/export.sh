#!/usr/bin/env bash
set -euo pipefail
IN="$1"; T="${2:-x}"; B="${IN%.*}"
# --sans-meta : retire les métadonnées du conteneur (dont hyperframes_renderer / hyperframes_version)
META=""; [ "${3:-}" = "--sans-meta" ] && META="-map_metadata -1 -map_chapters -1"
# Dans un projet video-toolbox : sortie dans 5-exports/<nom-du-projet>_<cible>
R="$(cd "$(dirname "$IN")" && pwd)"; while [ "$R" != "/" ] && [ ! -f "$R/PROJET.md" ]; do R="$(dirname "$R")"; done
if [ -f "$R/PROJET.md" ]; then mkdir -p "$R/5-exports"; N="$(basename "$R")"; B="$R/5-exports/${N#????-??-??-}"; fi
# Son normalisé à -14 LUFS (réseaux), crête -1 dBTP. LUFS=-16 pour changer (ex. valeur du style).
# Deux passes : mesure, puis correction linéaire (une seule passe = gain dynamique, le son « pompe »).
I="${LUFS:--14}"; AF="anull"
if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$IN" | grep -q .; then
  M=$(ffmpeg -hide_banner -nostats -i "$IN" -vn -af "loudnorm=I=$I:TP=-1:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
  g(){ printf '%s' "$M" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
  AF="loudnorm=I=$I:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true"
fi
# Ne jamais écraser un export existant : l'ancien est renommé avec sa date.
safe(){ if [ -e "$1" ]; then mv "$1" "${1%.*}_ancien-$(date +%Y%m%d-%H%M%S).${1##*.}"; echo "ancien $1 gardé sous _ancien-<date>" >&2; fi; echo "$1"; }
case "$T" in reels|tiktok|shorts|9x16) T=vertical;; yt) T=youtube;; esac
case "$T" in
  x) ffmpeg -y -i "$IN" $META -c:v libx264 -profile:v high -pix_fmt yuv420p -r 60 -crf 18 -af "$AF" -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$(safe "${B}_x.mp4")"; OUT="${B}_x.mp4";;
  youtube) ffmpeg -y -i "$IN" $META -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -af "$AF" -ar 48000 -c:a aac -b:a 320k -movflags +faststart "$(safe "${B}_yt.mp4")"; OUT="${B}_yt.mp4";;
  vertical) ffmpeg -y -i "$IN" $META -vf "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2" -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 18 -af "$AF" -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$(safe "${B}_9x16.mp4")"; OUT="${B}_9x16.mp4";;
  gif) ffmpeg -y -i "$IN" $META -vf "fps=25,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" "$(safe "${B}.gif")"; OUT="${B}.gif";;
  master) ffmpeg -y -i "$IN" $META -c:v prores_ks -profile:v 3 -pix_fmt yuv422p10le -c:a pcm_s16le "$(safe "${B}_master.mov")"; OUT="${B}_master.mov";;
  *) echo "cible: x|youtube|vertical (reels, tiktok, shorts)|gif|master"; exit 1;;
esac
ls -lh "$OUT"
if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$OUT" | grep -q .; then
  ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | tail -n 12
fi
