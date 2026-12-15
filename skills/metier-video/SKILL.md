---
name: metier-video
description: Référentiel métier du montage, de la réalisation, du motion design et du social media, avec les termes techniques et les valeurs chiffrées des pros. Utiliser pour analyser une vidéo de référence (/video-inspire), juger une vidéo (/video-review, Gemini le reçoit en entier), écrire un brief ou corriger un montage.
---
# Référentiel métier vidéo

Vocabulaire et repères chiffrés d'une agence. Une critique ou une analyse nomme la technique (terme exact), le moment (timecode, n° d'image) et la valeur (s, px, %, courbe). Les valeurs sont des repères de départ, la vidéo de référence ou le style guide les remplacent.

## 1. Montage (chef monteur)
- **Durée moyenne de plan (ASL)** = durée ÷ nombre de plans. Repères : short vertical 0,8-2 s ; pub produit 16:9 1-2,5 s ; motion design explicatif 1,5-3 s ; institutionnel 2-4 s ; documentaire 4-8 s. Varier : un plan long (respiration) après une salve de plans courts.
- **Coupe franche (cut)** par défaut. **Coupe sur l'action** : couper pendant le mouvement, il continue dans le plan suivant. **Raccord mouvement / regard / direction** : même sens de déplacement, même ligne de regard, règle des 180°.
- **Match cut** : une forme, une couleur ou un mouvement identique relie deux plans. **Smash cut** : rupture brutale de ton ou de son. **Jump cut** : saut dans le même cadre, voulu (face caméra rythmée) ou faute (saut de pose involontaire). **Punch-in** : recadrage serré 110-130 % du même plan pour relancer.
- **J-cut** : le son du plan suivant arrive 0,2-0,6 s avant l'image. **L-cut** : le son du plan précédent continue sur l'image suivante.
- **Plan de coupe (cutaway) / B-roll** : image d'illustration sur la voix, cache un saut, prouve ce qui est dit. **Insert** : gros plan sur un détail (écran, chiffre, main).
- **Montage sur le rythme** : coupes sur les temps ou demi-temps de la musique (`beats.py`, BPM), accents visuels sur les accents musicaux. Tolérance ±1 image.
- **Structure** : accroche → problème → solution / preuve → bénéfices → appel à l'action. Une relance (nouvelle info, nouvelle image, changement de cadre) toutes les 2-4 s. Une **respiration** (0,5-1 s plus calme) avant le moment fort.

## 2. Réalisation / direction artistique
- **Cadrage** : très gros plan, gros plan (visage), plan rapproché poitrine, plan taille, plan américain, plan d'ensemble. **Headroom** 5-10 % du cadre. **Règle des tiers**, regard dans l'espace libre (lead room).
- **Hiérarchie visuelle** : un seul élément héros par plan (taille, contraste, mouvement), le reste en soutien. **Espace négatif** pour laisser respirer. Marges sûres ≥ 5 % du cadre.
- **Profondeur** : premier plan / sujet / fond, flou de profondeur, parallaxe (couches à vitesses différentes), lumière qui découpe le sujet.
- **Couleur** : palette 60-30-10 (dominante, secondaire, accent), étalonnage cohérent entre plans (balance des blancs en K, contraste, saturation), **LUT** commune, un seul accent pour ce qui compte. Rupture d'étalonnage = faute, sauf intention.
- **Mouvements de caméra** : push-in (travelling avant lent, 1,00 → 1,05-1,10 sur le plan), pull-out, pan, tilt, dolly latéral, whip pan (filé rapide qui sert de transition), caméra portée (micro-tremblement), orbite. Un mouvement par plan, motivé.
- **Transitions** : une seule grammaire par film. Motivées par un mouvement, une forme (match), un son ou un sens. Familles : coupe, fondu enchaîné (lent, émotion), fondu au noir (fin de partie), volet / wipe, whip, zoom, masque (forme ou lettre qui révèle), morph / élément partagé (un objet passe d'un plan à l'autre). Pas de double exposition ni d'image vide non voulue.
- **Finition** : aucun artefact IA (mains, doigts, visages, faux texte, objets qui apparaissent), pas de banding (grain léger ou 10 bits), pas d'aliasing sur le texte fin, pas de flash, pas d'image noire, export propre (débit, pas de saccade).

## 3. Motion design
- **12 principes de l'animation** : anticipation, squash & stretch, staging (mise en scène lisible), pose-à-pose, follow-through et overlapping action (les parties s'arrêtent en décalé), slow in / slow out (accélération, décélération), arcs (trajectoires courbes), action secondaire, timing, exagération, volume, appeal.
- **Courbes (easing)** : entrée `power3.out` / `expo.out` (arrive vite, se pose), sortie `power2.in`, aller-retour `power2.inOut`, dépassement `back.out(1.4)`. Linéaire seulement pour les défilements continus. **Ressort** : amortissement 1,0 (sans rebond, UI sérieuse), 0,8 (un léger rebond, défaut), 0,5 (joueur).
- **Durées** : micro-interaction 0,15-0,3 s ; entrée d'élément 0,4-0,7 s ; transition de plan 0,3-0,6 s ; tenue de lecture ≥ 0,3 s par mot (≥ 1,2 s pour une ligne). **Stagger** (décalage) 0,04-0,1 s entre éléments.
- **Typographie cinétique** : mot par mot, ligne par ligne, révélation par masque, tracking qui se resserre, poids qui change, mots-clés en accent. Le texte ne fait jamais bouger la mise en page (place réservée, pas de reflow).
- **Techniques** : masque / track matte, révélation par trait (stroke draw), morph de formes, élément partagé entre deux scènes (shared element), 2,5D (couches en perspective, rotateY 6-15°), 3D légère (Three.js), parallaxe, particules, compteur animé (chiffre qui monte, ≥ 1,2 s lisible à la fin), graphiques qui se dessinent, UI animée (curseur, clic, cases qui se cochent), lumière qui balaie (sheen), flou de mouvement (obturateur 180° : flou = moitié du déplacement par image).
- **Système** : mêmes courbes, mêmes durées, mêmes rayons d'angle, même grille pour tout le film. Un effet raté se remplace par un meilleur, jamais par rien.

## 4. Typographie et lisibilité
- Hiérarchie par l'échelle (ratio 1,25-1,6 entre niveaux), le poids et la couleur. 2 familles maximum. Interlignage 1,1-1,2 pour les titres. Tracking serré sur les gros titres (−1 à −3 %).
- Tailles minimales en 1080 p : texte courant 32-40 px, sous-titres 44-72 px, chiffres héros 120-300 px. Contraste ≥ 4,5:1.
- Sous-titres sociaux : 2-4 mots par carton, ≥ 0,45 s, mot actif en accent, position fixe, jamais sur le visage, synchro ±0,1 s.

## 5. Son
- Voix −16 à −14 LUFS intégrés selon la plateforme, crête ≤ −1 dBTP. Musique −18 à −22 dB sous la voix avec **ducking**.
- **Sound design** : whoosh sur les transitions, impact / hit sur les arrivées fortes, riser avant une révélation, clic et pop sur l'UI, room tone pour éviter les trous. Le son vend le mouvement : une animation sans bruitage paraît plus lente.
- Coupe sur la respiration ou la consonne, jamais au milieu d'un mot ; pas de silence voix > 0,8 s sans raison.

## 6. Social media
- **Accroche** (hook) avant 1,5 s : mouvement, visage, promesse chiffrée ou question. **Pattern interrupt** : casser le rythme toutes les 2-4 s (changement de cadre, zoom, carte, son).
- **Open loop** : promettre une réponse plus tard pour garder jusqu'au bout. **Boucle** : la fin relance le début (shorts).
- Compris sans le son : sous-titres incrustés, texte qui porte le message.
- Zones sûres 9:16 (1080x1920) : 220 px en haut, 380 px en bas, 120 px à droite. Durées : Shorts ≤ 60 s, Reels ≤ 90 s, TikTok 15-60 s conseillé, pré-roll YouTube 6-15 s, LinkedIn 30-90 s.
- Un seul appel à l'action, tenu ≥ 1,5 s, dit et écrit.

## 7. Comment décrire ce qu'on voit (analyse ou critique)
Pour chaque moment : `[début-fin s] plan (cadrage, sujet) · technique (terme exact) · courbe et durée · transition d'entrée et de sortie · texte (police, taille px, poids, animation) · couleur · son (musique, bruitage, voix)`. Puis la recette dans nos outils : preset de `library/` le plus proche (`CATALOG.md`), ou réglages HyperFrames / GSAP (courbe, durée, stagger, valeurs px).
