---
name: real-esrgan
description: Upscaler/nettoyer des images ou frames basse résolution (x2/x4).
---

# real-esrgan

Binaire portable (BSD-3) : releases de xinntao/Real-ESRGAN → `realesrgan-ncnn-vulkan`.
- `realesrgan-ncnn-vulkan -i frames/ -o up/ -n realesrgan-x4plus` (anime : `realesr-animevideov3`)
- Réassembler : `ffmpeg -framerate 30 -i up/%05d.png -i in.mp4 -map 0:v -map 1:a -c:v libx264 -crf 16 -pix_fmt yuv420p out.mp4`.
