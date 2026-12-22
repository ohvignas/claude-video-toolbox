---
name: motion-presets
description: Bibliothèque de presets d'animation (titres, transitions, bandeaux, logo animé, données, fonds, caméra, 3D) à proposer, monter, adapter ou créer. Utiliser dès qu'on parle d'animation, de transition, de titre, d'intro, de bandeau, de logo animé, de preset ou de galerie, avant d'écrire une animation à la main.
---

# Presets d'animation

Les presets sont dans `${CLAUDE_PLUGIN_ROOT}/library/`. Un preset = un fichier `library/presets/<id>.js`. Il prend couleurs, polices et mouvement du style du projet (`3-montage/style/`, voir `style-guide`) : rien n'est écrit en dur. Sans style client, le projet utilise `defaut` (livré).

## 1. Lire le catalogue
Lire `library/CATALOG.md` (généré) : sommaire par catégorie, puis par preset l'id, l'effet en chiffres, l'usage, la durée, les réglages `data-…` et `◆` pour la 3D. Ne jamais citer de preset de mémoire : seuls les ids du catalogue existent. Rien ne convient : chercher ensuite dans le registre HyperFrames (`${CLAUDE_PLUGIN_ROOT}/scripts/hf catalog --query "<effet>" --json`, puis `hf add <nom>`) avant d'écrire une animation à la main.

## 2. Proposer
Pour chaque moment du brief (intro, titre, transition, chiffre, bandeau, logo, fin), choisir un preset du catalogue pour les plans 2D de `plans.json` ; si l'utilisateur veut choisir, en proposer **2 ou 3** avec une phrase de différence chacun (« `x` : arrive d'un coup, 0,6 s ; `y` : lent, lumineux, 1,2 s »). S'il hésite : `${CLAUDE_PLUGIN_ROOT}/scripts/galerie` (§6). Le brief chiffré (`/video-new`) note l'id dans la colonne « preset » du tableau des plans. Pas de répétition : deux plans voisins n'ont pas le même preset ; viser des caractères différents.

## 3. Monter
1. `${CLAUDE_PLUGIN_ROOT}/scripts/run style.py apply <style>` (écrit `3-montage/style/` : `style.css`, `style.js`, `design.md`).
2. Copier dans `3-montage/assets/` le moteur, la feuille de style, le logo de repli et le HDRI des presets 3D :
   `cp "${CLAUDE_PLUGIN_ROOT}/library/dist/motion-lib.js" "${CLAUDE_PLUGIN_ROOT}/library/motion.css" 3-montage/assets/ && cp -R "${CLAUDE_PLUGIN_ROOT}/library/assets/." 3-montage/assets/`
3. Partir de `library/composition.template.html` (16:9 ; la variante 9:16 est décrite dans son en-tête). Un plan = un `.clip` avec `data-start`, `data-duration`, `data-track-index`.
4. Dans le clip : `<div class="ref" data-preset="<id>" data-<réglage>="…"></div>`. Réglages et valeurs par défaut : colonne « Réglages » du catalogue. Interdits en réglage : `start`, `duration`, `preset`, `width`, `height`, `composition-id`, `track-index`, `track-kind`.
   Caméra (`push-in-lent`…) : agit sur les plans des pistes inférieures, rien à l'écran seul.
5. Sans preset 3D (◆), supprimer l'import map Three.js et le bloc « 3D » du modèle. Garder `await MotionLib.precharger()` dans tous les cas.
6. `${CLAUDE_PLUGIN_ROOT}/scripts/hf check` puis `${CLAUDE_PLUGIN_ROOT}/scripts/hf preview`. Pas de rendu avant que l'utilisateur ait regardé.

## 4. Adapter
Quand les réglages ne suffisent pas : copier le code du preset (`library/presets/<id>.js`) dans la scène, changer ce qu'il faut, et garder :
- `M` (mouvement du style : `M.easeIn`, `M.easeOut`, `M.dur`, `M.stagger`, `M.amort`) et les variables `var(--…)` / `T('--…')` ;
- l'entrée → vie → sortie (jamais de plan figé) et la timeline finie.
Noter dans `PROJET.md` : « adaptation de `<id>` : ce qui change ». Une adaptation déclarée est acceptée par la QA ; un preset monté dont l'id n'est pas au catalogue ne l'est pas.

## 5. Créer un preset
Réservé aux contributeurs du dépôt (écrire dans `library/presets/`) : un utilisateur du plugin adapte dans son projet (§4) au lieu d'ajouter un preset. Seulement si aucun preset du catalogue ne convient. Règles (vérifiées par le build) :
- id = nom de fichier, kebab-case ASCII, jamais renommé ensuite ; `cat` = une des catégories de `library/CATALOG.md` (orthographe exacte) ;
- aucune couleur en dur (seuls `#fff`, `#000`, `rgba(255,255,255,…)`, `rgba(0,0,0,…)`) : `var(--accent)`, `T('--accent')` ;
- timeline finie : ni `repeat: -1`, `Date.now`, `performance.now`, `requestAnimationFrame`, `setTimeout`, `Math.random` (hasard seedé) ;
- entrée → vie → sortie ; entrées, sorties et décalages viennent de `M` ; un ease en dur n'est admis que déclaré dans `signature: { ease, raison }` ;
- dessiné sur la scène de référence 480×270 (16:9) **et** 270×480 (9:16), agrandie par `scale(4)`.
Procédure : écrire `library/presets/<id>.js` (en-tête de `library/core.js` pour l'API, un preset proche comme modèle) → `node ${CLAUDE_PLUGIN_ROOT}/scripts/library.mjs` (règles + `dist/` + `CATALOG.md`) → rendu de contrôle `python3 ${CLAUDE_PLUGIN_ROOT}/tests/render/lot.py --style defaut --format 16:9 <id>` puis `--format 9:16` (hors sandbox : rendu et ffmpeg) → regarder la planche, `freezedetect` sans image figée, `hf check` sans erreur → commit de `library/presets/<id>.js`, `dist/` et `CATALOG.md`.

## 6. Montrer la galerie
`${CLAUDE_PLUGIN_ROOT}/scripts/galerie` régénère `dist/` et `CATALOG.md`, sert `library/` en local et imprime l'URL de `gallery.html` : choisir le style, le fond, voir chaque preset. À lancer quand l'utilisateur veut choisir en regardant.

## Contrôle
`style.py check-video <film.mp4>` compare l'image à la palette complète du style (couleurs et tokens) : un preset monté sans adaptation doit passer. Un ease signature déclaré par un preset n'est pas un écart au style.
