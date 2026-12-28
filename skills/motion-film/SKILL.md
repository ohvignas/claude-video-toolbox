---
name: motion-film
description: Règles de direction pour tout film ou boucle motion fait avec HyperFrames - brief chiffré, timing d'abord, ressorts, caméra, taille du héros, boucle sans couture, définition de fini. Utiliser en complément du skill hyperframes pour toute animation, mascotte, explainer, clip synchro musique.
---

# Direction motion (appliquée à HyperFrames)

Le choix des techniques et le plan se font avant, avec `direction-premium`.

Le moteur est HyperFrames (lire le skill `hyperframes`). Ce skill fixe **comment diriger** : HyperFrames rend une timeline en pause image par image, donc chaque image est déterministe — garder cette propriété (pas de `Math.random` non seedé, pas d'état accumulé, pas d'horloge).

## À lire selon le moment (dans `references/`)
- **Brief et horloge** : `grammaire-film.md` (histoire en 5 lignes, actes par durée, raccords et leur test, courbe de rythme) et `formats-courts.md` (boucle, signature, teaser vertical, mise à jour, explicatif, film de marque, générique). Direction visuelle d'une marque sans système : `style-guide/references/mondes-graphiques.md`.
- **Avant le rendu final** : `gout.md` (interdits, qualités, grille de planche contact de 20 points, passe de finition). Son : skill `sound-design`.

## Brief en 10 cailloux (écrire avant de coder)
```
SUJET    une idée par plan
TEMPS    durée, fps, 1920x1080 (ou 1080x1920), BPM
PALETTE  hex exacts, 1 accent
TYPO     police, graisse, taille px, tracking
PLANS    quoi bouge, de quelle frame à quelle frame
EASING   cubic-bezier(...) ou ease GSAP nommé, jamais « smooth »
TENUES   0.3 s par mot + 0.5 s
INTERDITS glow, dégradés violets, fade-in partout, zoom ou filé sans raison, texte seul sur fond uni, texte non listé
QA       instants à vérifier en snapshot
BOUCLE   dernière frame coule dans la première
```

## Temps
- Horloge maître : voix off (mots horodatés), beats (`librosa`) ou liste d'événements. Tout est calé dessus, rien à la main.
- Frames par temps = fps × 60 / BPM. Chaque son tombe 1 frame après son événement image.

## Mouvement
- Amortissement : 1.0 UI/texte, 0.8 produit/logo (1 rebond), 0.5 personnage/comédie (2 rebonds).
- Entrée `cubic-bezier(0.16,1,0.3,1)`, sortie `cubic-bezier(0.7,0,0.84,0)` 40–50 % plus courte, pop `cubic-bezier(0.34,1.56,0.64,1)`.
- Stagger : lettres 1 frame, mots 60–120 ms, éléments 40–80 ms. Chevauchement 30–50 %.
- Image 0 = miniature sur les réseaux : le titre ou l'image clé est déjà à l'écran à 0 s, rien n'entre depuis le vide.
- Animer seulement des transformations (`x`, `y`, `scale`, `rotation`, `opacity`), jamais `top`/`left`/`width` : ces propriétés s'arrondissent au pixel et saccadent au rendu image par image (`hyperframes check` le signale).
- Un chiffre dit par la voix = le point focal de l'écran : il s'anime et arrive à sa valeur finale sur le mot (± 0,1 s), puis tient ≥ 1,2 s. Un compteur part de 0 à sa première image.
- Squash : accroupi 1.2×0.75, décollage 0.85×1.28, atterrissage 1.25×0.75, volume conservé.

Presets : pour titres, transitions, bandeaux, logo, données, fonds, partir du catalogue (skill `motion-presets`). Un ease signature déclaré par un preset n'est pas un écart au style ; le reste des mouvements vient de `STYLE.mouvement` via `M`.

## Caméra et cadre
35 mm décor, 50 mm action, 85 mm visage. Héros ≥ 170 px de large à 1080p, mesuré par plan. Énergie = coupes sur le temps et vrais gestes de caméra : filé, plongée ou recul au raccord, avec flou de mouvement, reliés par le sens (`direction-premium`). Pas de zoom lent posé pour meubler. Texte entièrement dans le cadre ou dehors. Collisions supprimées par design (couloirs séparés), pas corrigées.

## Boucle de travail
Rushes : couper et valider le montage parlé **avant** d'animer, sinon chaque coupe décale toutes les animations.
1. Brief + horloge → 2. `${CLAUDE_PLUGIN_ROOT}/scripts/hf snapshot` aux instants QA, **un** tour de correction (cadrage, taille, focus) → 3. `${CLAUDE_PLUGIN_ROOT}/scripts/run perf_lint.py` puis `${CLAUDE_PLUGIN_ROOT}/scripts/hf check --json` → 4. `rendu.py plan --start … --end …` pour un plan retouché, `rendu.py brouillon` pour le film → `/video-qa` → 5. `rendu.py final` → `/video-export` (`/video-render` fait 4 et 5).

## Vitesse de rendu (à respecter en écrivant)
Le rendu capture chaque image dans Chrome : ce qui coûte à l'écran coûte × nombre d'images. Chiffres HyperFrames : une seule propriété CSS lourde a fait passer 300 images 1080p de 9,8 s à 25,0 s.
- `backdrop-filter` : 3 au plus dans le film, jamais animé plein cadre ; `filter: blur()` ≤ 20 px, et un fond flou statique = une image pré-rendue.
- Pas de dizaines d'éléments ombrés (`box-shadow`) qui bougent en même temps : ombre sur le parent ou image.
- Images à la taille d'affichage (≤ 3840 px de large pour du 1080p) ; vidéos sources en fichiers locaux, jamais pilotées par `play()`/`currentTime`, animer un `div` qui les enveloppe.
- Un seul `@font-face` par police, à la racine. Carton sans timeline : `data-no-timeline` sur la racine (sinon ~45 s d'attente par rendu).
- Flou de mouvement : `data-motion-blur="on"` sur la racine (`-shutter 240` subtil, `720` + `-samples 64` fort), seulement pour la livraison ; il coûte 1,5 à 3× le rendu. Les brouillons le coupent (`rendu.py brouillon`).
- Variantes (prénom, prix, langue, format) : `data-composition-variables` + `rendu.py batch`, jamais une copie de la composition par variante (référence `render-export/references/hyperframes-rendu.md` §4).

## Fini (à mettre dans le brief)
> Fini = la vidéo complète est rendue, chaque contrôle passe avec son chiffre, les notes de version sont écrites. Rendu raté, police manquante, timeout = obstacle ordinaire : corrige et continue. Stop seulement pour un asset que seul l'utilisateur peut fournir.

## Style guide
Aucune couleur, police ou easing en dur : `style/style.css` (`var(--couleur-*)`, `var(--police-*)`) et `style/style.js` (`STYLE.mouvement`). Pas de style client → `defaut` (livré) ; proposer `/video-style` si la vidéo est pour une marque (skill `style-guide`).
