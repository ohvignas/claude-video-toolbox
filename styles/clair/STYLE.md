# Style guide : Clair

version: 1 · créé: 2026-12-14 · design livré avec video-toolbox
statut: livré   <!-- lecture seule : pour l'adapter, le dupliquer (voir en bas) -->
Valeurs exactes : `style.json`. Les tokens CSS (`--bg`, `--accent`, `--font-title`...) sont dans son bloc `design`.

## 1. À quoi sert ce design
- Direction « brutal clair » de la chaîne : fond clair à grille de points, contours noirs francs, ombres pleines décalées, aucun dégradé ni lueur.
- Pour explainers, tutos et pages à lire : le fond clair garde les textes lisibles.

## 2. Couleurs
- Fond `#F4F4F4`, cartes `#FFFFFF`, texte `#1A1A1A`, texte secondaire `#5C5C5C`, grille de points `#C9C9C9`.
- Accent rose `#E6007E` toujours en aplat (les variantes claire, foncée et le second accent valent le même rose).
- Succès `#12B76A`, alerte `#F5B700`.

## 3. Typographie
- Titres : Montserrat 900 (-0.035em). Texte : Poppins. Chiffres et code : JetBrains Mono.
- Rayons : 20 px (cartes), 14 px (boutons). Contours 1.5 px, ombres pleines `5px 5px 0 #1A1A1A`.

## 4. Mouvement
- Énergie vive : entrée `expo.out` 0.5 s, sortie `power2.in`, décalage 0.07 s, amortissement 0.8.

## 5. Logo
- Logo de la boîte à outils (`logos/logo.png`), en bas à droite, 160 px, marge 48 px, à la fin du film. À remplacer par celui du client dans la copie.

## 6. Voix
- Aucune voix imposée : elle se choisit par projet (ElevenLabs), avec l'utilisateur.

## 7. Utiliser ou dupliquer
- Utiliser tel quel : `projet.py new "Mon film"` (c'est le style par défaut) ou `--style clair`.
- Faire celui d'un client : `style.py new "Mon client" --from clair`, puis `style.py add "Mon client" <logo, police, son>` et modifier `couleurs` / `design` dans son `style.json`.
- Ce dossier n'est jamais modifié : `style.py add` le refuse.
