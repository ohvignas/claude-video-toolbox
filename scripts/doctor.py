#!/usr/bin/env python3
"""État de la stack video-toolbox."""
import importlib.util, os, pathlib, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
def line(ok, txt): print(("OK  " if ok else "--  ") + txt)
for b, why in [("ffmpeg", "encodage"), ("node", "HyperFrames"), ("npx", "HyperFrames"), ("uv", "connecteur Blender"), ("blender", "3D (option)"), ("realesrgan-ncnn-vulkan", "upscale (option)")]:
    line(shutil.which(b), f"{b} — {why}")
for m, why in [("keyring", "coffre de clés"), ("imageio", "QA"), ("numpy", "QA"), ("librosa", "beats"), ("faster_whisper", "transcription"), ("rembg", "détourage"), ("higgsfield_client", "Higgsfield scripts (option)")]:
    line(importlib.util.find_spec(m), f"python {m} — {why}")
line(shutil.which("auto-editor"), "auto-editor — dérush")
hf = pathlib.Path.home() / ".claude/plugins/cache/hyperframes/hyperframes"
line(hf.exists() and any(hf.iterdir()), "plugin HyperFrames officiel (skills /hyperframes:*) — sinon : claude plugin install hyperframes@hyperframes")
try:
    import vault
    for k, ok in vault.status().items(): line(ok, f"clé {k} (option, scripts)")
except Exception as e: line(False, f"coffre : {e}")
home = pathlib.Path(os.environ.get("VIDEO_TOOLBOX_HOME", pathlib.Path.home() / ".video-toolbox"))
mem = home / "MEMORY.md"
line(mem.exists() and "statut: rempli" in mem.read_text(), f"mémoire {mem} remplie")
lu = home / "last_update"; line(lu.exists(), "dernière mise à jour : " + (lu.read_text().strip() if lu.exists() else "jamais"))
print("\nConnecteurs (elevenlabs, heygen, openrouter, higgsfield, treg, blender) : vérifier dans /mcp.")
print("Installer / réparer : bash scripts/setup.sh")
