# Personnages détourés et décors en calques

Vérifié le 2026-12-22 (docs Google, OpenRouter, fal). Les modèles changent : relire prix et options avec `model-selection` avant de générer. Modèle de référence ce jour-là : **Nano Banana 3** de Google, sorti le 8 décembre 2026.

## Ce qu'il apporte au montage
| Capacité | Accès | Idée de plan |
|---|---|---|
| Fond transparent natif (PNG RGBA) | fal `google/nano-banana-3`, `background: "transparent"`, `output_format: "png"` | personnage devant et derrière un titre, un schéma, une interface |
| Même personnage partout (jusqu'à 14 images de référence) | `…/edit`, `image_urls` | une héroïne qui traverse le film, change d'époque ou de tenue |
| Image découpée en 3 à 6 calques, fond reconstruit derrière | `…/layer-decomposition` | vraie parallaxe : la caméra passe entre les couches |
| Objets extraits, à leur place ou centrés | `…/segment`, jusqu'à 10 `objects` | un objet du décor s'envole, se range, devient une icône |
| Carte de profondeur | `…/dense-perception`, `task: "metric_depth"` | flou de mise au point, brume, texte posé dans la profondeur |
| Retouche limitée à une zone | `…/edit` avec `mask_url` (blanc = modifiable) | une lampe s'allume, un écran change, le reste ne bouge pas |
| Image tirée d'une vidéo | `…/video-to-image` | raccorder une image fixe à un plan filmé |

Le connecteur OpenRouter génère et modifie avec `google/gemini-nano-banana-3`, mais son outil n'a pas d'option de fond : pour la transparence, passer par fal ou par l'API OpenRouter (`POST /images`, `background`).

## Prix constatés
- fal : environ 0,04 $ en 1K, 0,06 $ en 2K par image. OpenRouter : 0,034 $ et 0,050 $.
- Coûts réels relevés (décembre 2026, 1K) : 0,043 à 0,045 $ avec `thinking_level: "minimal"`, 0,05 à 0,06 $ en `medium`. Prévoir la fourchette haute dans le devis.
- Calques, extraction, profondeur : pas de devis disponible. Compter une image par calque et lire `usage` après le premier essai.
- Un personnage en pied tient en 1K (portrait) pour un film 1080p. Le 2K sert aux zooms.
- Décor sans personnage : garder le modèle d'image le moins cher. Détourage simple d'une personne : `scripts/detourer.sh`, gratuit.

## Méthode
1. **Fiche personnage** : une image de référence validée, fond transparent, tenue et couleurs décrites. La déclarer dans `plans.json` : `"personnages": {"lea": {"reference": "2-generes/lea.png", "description": "…"}}`.
2. Chaque plan où il apparaît porte `"personnage": "lea"` et se génère par modification de cette référence, jamais depuis un texte seul. L'image de départ d'un plan filmé aussi.
3. Demander des calques séparés pour ce qui bouge : décor, personnage, objet tenu. Une pièce rigide (bras de machine, porte, aiguille) se génère seule et pivote avec `articule`.
4. Contrôler chaque PNG sur fond clair **et** sur fond sombre : frange, cheveux, trous, mains. Comparer le visage à la référence.
5. Poser une ombre au sol et la lumière du décor sur le personnage. Sans elles, il a l'air collé.

## Règles
- Un personnage immobile n'est pas un plan : `respire`, plus un geste, un changement de pose ou un objet qui passe.
- Un vrai mouvement de corps reste un plan filmé généré ; ne pas déformer un visage ou une main pour l'imiter.
- Ne pas générer une personne réelle sans son accord. Les images portent le filigrane invisible SynthID.
- Texte à l'écran : toujours en HTML, jamais dans l'image.
