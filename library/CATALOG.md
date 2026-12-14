# Catalogue des presets d'animation (1)

Fichier généré par `scripts/library.mjs`, ne pas éditer. Un preset = `library/presets/<id>.js`. Chaque preset prend couleurs, polices et mouvement du style du projet (`3-montage/style/`). Monter : `<div data-preset="<id>">` dans un `.clip` ; réglages : `data-<clé>="…"` sur l'élément ou un parent. ◆ = 3D (Three.js).

## Sommaire

| Catégorie | Nombre | Presets |
|---|---|---|
| **Fonds** | 1 | `fond-uni` |

Total : 1 presets, dont 0 en 3D.

## Fonds

| id | Nom | Effet | Usage | Durée | Réglages (data-…) |
|---|---|---|---|---|---|
| `fond-uni` | Fond uni | Aplat de la couleur du style (fond, surface ou accent), avec une très légère vignette qui respire pour que le plan ne soit jamais figé. | Fond neutre par défaut sous n'importe quelle animation | 8 s | `couleur`="bg", `vignette`=true |
