---
name: ffmpeg
description: Moteur sous tout : couper, assembler, filtres, audio, encodage, analyse. Utiliser pour toute manipulation vidéo/audio en ligne de commande.
---

# ffmpeg

## Recettes
- Infos : `ffprobe -v error -show_streams -show_format -of json in.mp4`
- Couper précis frame : `ffmpeg -ss 12.48 -i in.mp4 -t 18.54 -c:v libx264 -crf 16 -c:a aac out.mp4` (copie `-c copy` = rapide mais sur keyframes)
- Concat : `ffmpeg -f concat -safe 0 -i list.txt -c copy out.mp4`
- Transition : `-filter_complex "[0][1]xfade=transition=fade:duration=0.5:offset=4.5;[0:a][1:a]acrossfade=d=0.5"`
- Fondus audio aux coupes : `afade=t=in:d=0.03,afade=t=out:st=END-0.03:d=0.03`
- Silences : `-af silencedetect=n=-35dB:d=0.35 -f null -`
- Freeze : `-vf freezedetect=n=-60dB:d=0.5 -f null -`
- Plans : `-vf "select='gt(scene,0.3)',showinfo" -f null -`
- Loudness : `-af loudnorm=I=-14:TP=-2:LRA=11` ; mesure `-af ebur128=peak=true -f null -`
- Ducking : `[music][voice]sidechaincompress=threshold=0.05:ratio=8`
- Sous-titres : `-vf subtitles=s.srt:force_style='Fontname=Inter,FontSize=22,Outline=2'`
- Étalonnage : `eq=contrast=1.05:saturation=1.1`, LUT `lut3d=look.cube`
- Stabiliser : `vidstabdetect` puis `vidstabtransform`
- Vitesse : `setpts=0.5*PTS,atempo=2`
- Planche contact : `-vf "fps=4,scale=480:-1,tile=6x6" -frames:v 1 contact.png`
- Forme d'onde : `-filter_complex showwavespic=s=1600x200 -frames:v 1 wave.png`
- Alpha : ProRes 4444 `-c:v prores_ks -profile:v 4 -pix_fmt yuva444p10le` ou WebM `-c:v libvpx-vp9 -pix_fmt yuva420p`
Install : `brew install ffmpeg` | `winget install ffmpeg` | `apt install ffmpeg`.
