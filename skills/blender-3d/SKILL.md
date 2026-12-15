---
name: blender-3d
description: Construire modèles, costumes, props et rendus 3D via Blender headless en Python, exporter GLB à intégrer dans une composition HyperFrames (three.js). Utiliser pour mascotte, costume, décor 3D, turnaround, rendu Cycles/Eevee.
---

# Blender par script

```bash
B="$(python3 "${CLAUDE_PLUGIN_ROOT}/skills/blender-core/scripts/run_in_blender.py" --which)"   # marche même si « blender » n'est pas dans le PATH
"$B" -b --factory-startup -P build.py          # construit + exporte
"$B" -b scene.blend -E CYCLES -o //out/f_#### -a   # rendu séquence
```
Workflow : script → export GLB (`bpy.ops.export_scene.gltf(filepath=..., export_format='GLB')`) → rendu d'une planche (face, 3/4, profil, dos, variantes) → **la regarder soi-même**, corriger 2 fois max. Juger « à taille téléphone ».

Brief costume : mêmes unités et pivots que le modèle de base, posé sur la rest pose ; helpers purs en forme close (`setX(obj, valeur 0..1)`) ; contrainte chiffrée « ne traverse jamais le visage (vérifier numériquement) » ; matériaux tissu = sheen + fuzz ; exporter GLB + module ES (`loadX`, `wearX`, ...).

Interactif plutôt que script : mcp-for-blender (`DISABLE_TELEMETRY=true`) ou blender-skills :
```
/plugin marketplace add EL4CTEO/blender-skills
/plugin install blender-agent-skills@blender-agent-skills
```
