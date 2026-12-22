---
name: direction-premium
description: Décide pour CHAQUE plan la meilleure technique (plan filmé généré, 3D, personne détourée, image en relief, capture, motion design, raccord, son), écrit le plan complet, le fait noter avant le montage, puis monte avec le socle premium. À utiliser par défaut pour toute création de vidéo, avant d'écrire la moindre animation. Évite l'effet diaporama.
---

# Direction premium (niveau par défaut)

Le cerveau décide seul des techniques. L'utilisateur valide le script, le storyboard, le prix et la publication, rien d'autre. `"niveau": "simple"` seulement si l'utilisateur le demande (tuto filmé à l'écran, brouillon).

`$P` = `${CLAUDE_PLUGIN_ROOT}`.

## 1. Voir ce qui est disponible
`$P/scripts/run plans.py outils`, puis chercher par nom les connecteurs de génération (OpenRouter, fal, Higgsfield) et la 3D. Un outil absent se remplace par le choix suivant du tableau, jamais par du texte sur un fond.

## 2. Choisir la technique : l'intention commande
`$P/scripts/run plans.py choisir` donne le tableau à jour :

| Le plan montre | Technique, dans l'ordre |
|---|---|
| une personne, une époque | plan filmé généré, titre géant **derrière** la personne détourée |
| un personnage qui revient, ou face à une interface | même personnage détouré, une référence pour tout le film |
| un lieu, une idée | plan filmé, ou image générée en relief 2,5D |
| un geste | plan filmé en gros plan, un seul geste |
| un objet, un mécanisme | scène 3D pré-rendue ; la cause puis l'effet, sur le mot |
| un chiffre, un schéma | motion design : compteur, courbe, éléments reliés |
| un logiciel | vraie capture, zoom sur l'endroit cité |
| une consigne | typographie cinétique |
| la marque | logo du style |

Règles vérifiées par le script : 2D sur 40 % du film au plus, jamais 3 plans 2D de suite, un plan filmé ou 3D au moins toutes les 45 s, 4 techniques différentes au-delà de 60 s, un son par plan, aucun raccord spécial 3 fois de suite.

**Budget** : une image en relief coûte environ 20 à 30 fois moins qu'un plan filmé. Mettre les plans filmés là où il y a une personne ou un geste, les images ailleurs. Un clip de 7 s peut servir deux plans. Modèles et prix : `model-selection`, selon la priorité de l'utilisateur.

**Personnages, calques, fond transparent** : lire `references/personnages-calques.md` dès qu'une personne apparaît dans deux plans générés, ou qu'une image doit prendre du relief.

## 3. Écrire `3-montage/plans.json`
```json
{"fin": 24.7, "niveau": "premium", "faits": {"1804": "source, ligne ou lien"},
 "plans": [{
  "id": 1, "debut": 0, "fin": 6.2, "voix": "Première étape : 1804…",
  "intention": "epoque", "type": "video", "sujet": "tisserand et son métier", "surface": 0.6,
  "prompt": "…", "source": "a-generer", "cout": 0.29,
  "techniques": ["titre-derriere", "accent-dans-la-scene"],
  "elements": [{"mot": "1804", "t": 1.02, "quoi": "titre géant derrière le tisserand", "entree": "tombe", "px": 370}],
  "premier_visible": 0, "sons": ["ambiance atelier", "impact sur la date"],
  "raccord": {"geste": "plonge", "pourquoi": "on entre dans les cartons du métier"}}]}
```
- `type` : `video`, `image`, `3d`, `2d`, `capture`. `source` : `a-generer` ou `existant`. `fichier` : le clip une fois fabriqué, chemin depuis le projet.
- `t` : le mot minuté par `captions.py`. Un texte absent de la voix porte `"hors_voix": true`.
- `jusqua` : instant où un texte disparaît, s'il déborde sur le plan suivant. Sans lui, le texte s'arrête avec le plan et doit avoir eu le temps d'être lu.
- `personnage` : nom d'une fiche de `"personnages": {"lea": {"reference": "2-generes/lea.png"}}`, exigé quand il revient.
- `geste` : `coupe`, `file`, `plonge`, `recule`, `volet`, `match`, `fondu-noir`, `fin`.

`$P/scripts/run plans.py verifier 3-montage/plans.json --budget <budget mémoire>` : corriger jusqu'à « OK ».

## 4. Faire noter AVANT de monter (`/video-plan`)
1. Storyboard : une image par plan, `3-montage/storyboard/img/p<id>.jpg` (vraie lumière, vraie typo, personnage dans le décor).
2. Un agent neuf joue le persona (`persona-review`, « Revue du storyboard »). Moins de 8 : corriger le plan.
3. `$P/scripts/run storyboard.py 3-montage "<titre>"` : une seule page, planche des visuels puis explication sous chaque scène ; refuse s'il manque un visuel. Montrer ce seul lien et le prix total. Attendre son « oui » avant toute génération payante.

## 5. Générer
Une image de départ validée, puis le plan filmé à partir d'elle. Prompt : focale, lumière en K, mouvement de caméra, un seul geste, palette, un accent du style dans la scène, « aucun texte ». Regarder chaque clip en planche et ne garder que les secondes propres. Tracer dans `2-generes/log.jsonl`.
- Détourer : `$P/scripts/detourer.sh plan.mp4 plan-detoure.webm` (`REMBG=1` pour un objet).
- 3D : `$P/library/premium/scene-3d/` montre le niveau attendu (matière réelle, usure, lumière rasante, profondeur de champ). Un objet vrai et reconnaissable du sujet, jamais des cubes, boules ou formes nues. Pré-rendre avec `node $P/scripts/rendre3d.mjs <scène> 3-montage/assets/x.mp4 <durée>`. Le film final ne calcule jamais de 3D.

## 6. Monter
Copier `$P/library/premium/{premium.css,premium.js,grain.png}` dans `3-montage/assets/` et partir de `gabarit.html`.
| Besoin | Geste |
|---|---|
| titre / date / étiquette / objet / capture | `monte` / `tombe` / `glisse` / `pose` / `ouvre` |
| trait, chiffre, image en relief | `trace`, `compte`, `relief` |
| personnage détouré vivant, pièce qui pivote | `respire`, `articule` |
| changer de plan | `file`, `plonge`, `recule`, `volet`, `coupe` |
Les presets (`motion-presets`) servent pour les données, les interfaces et le logo.

Look : grain léger au-dessus de tout, voile dégradé sous chaque texte, même étalonnage sur tous les plans, un seul accent. Bannis : formes 3D nues (cubes, boules), texte seul sur fond uni, cartes alignées qui apparaissent une par une, fondu partout, lueur sur le texte, image immobile.

Son : ambiance propre à chaque plan filmé, un bruitage par raccord et par arrivée forte, voix au-dessus.

## 7. Contrôler, puis rendre une seule fois
En parallèle : `node $P/scripts/prevol.mjs 3-montage` (écran vide, image figée, texte caché, trop petit ou trop court, flash) et `node $P/scripts/planche.mjs 3-montage planche.jpg <instants>`, avec un instant 0,1 s avant et après chaque raccord. `rendu.py final` refait ces contrôles et refuse un film qui échoue.

## Défauts déjà payés
| Défaut | Règle |
|---|---|
| écran vide pendant que la voix parle | premier élément ≤ 0,3 s |
| image figée | du nouveau toutes les 1,5 s en 2D, 4 s sur un plan filmé |
| sujet petit ou décentré | ≥ 40 % du cadre |
| texte petit, pâle ou trop bref | 36 px, contraste 4,5:1, 0,5 s + 0,2 s par mot |
| chiffre faux | chaque chiffre a sa source dans `faits` |
| même apparition partout | 3 fois de suite au plus |
