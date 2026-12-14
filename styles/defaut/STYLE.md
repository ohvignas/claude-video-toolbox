# Style guide : Défaut

version: 1 · créé: 2026-12-14 · design livré avec video-toolbox
statut: livré   <!-- lecture seule : pour l'adapter, le dupliquer (voir en bas) -->
Valeurs exactes : `style.json`. Les tokens CSS (`--bg`, `--accent`, `--font-title`...) sont dans son bloc `design`.

## 1. À quoi sert ce design
- Style par défaut de tout projet sans style de client : fond sombre, lueur rose, cartes en verre, boutons dégradés.
- Ambiance : premium, tech, dynamique.

## 2. Couleurs
- Fond `#07070B`, cartes `#121218` et `#1C1C24`, texte `#F4F4F4`, texte secondaire `#A9A9B8`.
- Accent rose `#E6007E` (clair `#FF4FA8`, foncé `#8A004B`), second accent violet `#7B3CFF`.
- Succès `#2BD67B`, alerte `#FFB547`. Lueur `rgba(230,0,126,.55)`.
- Un seul mot clé en accent par titre.

## 3. Typographie
- Titres : Montserrat 800, interlignage serré (-0.035em). Texte : Poppins. Chiffres et code : JetBrains Mono.
- Rayons : 24 px (cartes), 14 px (boutons).

## 4. Mouvement
- Énergie vive : entrée `expo.out` 0.6 s, sortie `power2.in`, décalage 0.07 s entre éléments, amortissement 0.8.

## 5. Logo
- Logo de la boîte à outils (`logos/logo.png`), en bas à droite, 160 px, marge 48 px, à la fin du film. À remplacer par celui du client dans la copie.

## 6. Voix
- Aucune voix imposée : elle se choisit par projet (ElevenLabs), avec l'utilisateur.

## 7. Utiliser ou dupliquer
- Utiliser tel quel : `projet.py new "Mon film"` (c'est le style par défaut) ou `--style defaut`.
- Faire celui d'un client : `style.py new "Mon client" --from defaut`, puis `style.py add "Mon client" <logo, police, son>` et modifier `couleurs` / `design` dans son `style.json`.
- Ce dossier n'est jamais modifié : `style.py add` le refuse.
