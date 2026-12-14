# Style guide : Minimal

version: 1 · créé: 2026-12-14 · design livré avec video-toolbox
statut: livré   <!-- lecture seule : pour l'adapter, le dupliquer (voir en bas) -->
Valeurs exactes : `style.json`. Les tokens CSS (`--bg`, `--accent`, `--font-title`...) sont dans son bloc `design`.

## 1. À quoi sert ce design
- Design sobre : fond sombre uni, aucune lueur, aucune ombre, un seul accent.
- Pour les contenus sérieux (formation, rapport, démo produit) où l'image doit rester au second plan.

## 2. Couleurs
- Fond `#0E0E10`, texte `#F2F2F2`, accent rose `#E6007E` (le reste est dérivé).
- Lueur transparente, halo 0 %, ombres désactivées.

## 3. Typographie
- Inter partout (titres 700, texte 400).

## 4. Mouvement
- Énergie posée : entrée `power3.out` 0.5 s, sortie `power2.in`, décalage 0.08 s, amortissement 1.0 (sans rebond).

## 5. Logo
- Logo de la boîte à outils (`logos/logo.png`), en bas à droite, 160 px, marge 48 px, à la fin du film. À remplacer par celui du client dans la copie.

## 6. Voix
- Aucune voix imposée : elle se choisit par projet (ElevenLabs), avec l'utilisateur.

## 7. Utiliser ou dupliquer
- Utiliser tel quel : `projet.py new "Mon film"` (c'est le style par défaut) ou `--style minimal`.
- Faire celui d'un client : `style.py new "Mon client" --from minimal`, puis `style.py add "Mon client" <logo, police, son>` et modifier `couleurs` / `design` dans son `style.json`.
- Ce dossier n'est jamais modifié : `style.py add` le refuse.
