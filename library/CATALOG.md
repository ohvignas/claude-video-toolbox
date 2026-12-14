# Catalogue des presets d'animation (14)

Fichier généré par `scripts/library.mjs`, ne pas éditer. Un preset = `library/presets/<id>.js`. Chaque preset prend couleurs, polices et mouvement du style du projet (`3-montage/style/`). Monter : `<div data-preset="<id>">` dans un `.clip` ; réglages : `data-<clé>="…"` sur l'élément ou un parent. ◆ = 3D (Three.js).

## Sommaire

| Catégorie | Nombre | Presets |
|---|---|---|
| **Fonds** | 8 | `fond-aurore`, `fond-degrade`, `fond-grain`, `fond-grille`, `fond-halo-trame`, `fond-projecteur`, `fond-studio-3d` ◆, `fond-uni` |
| **Fonds animés** | 3 | `bandes-halftone`, `champ-de-particules` ◆, `fond-vivant` |
| **Lumière & overlays** | 3 | `fuite-de-lumiere`, `reflet-qui-balaie`, `vignette-respirante` |

Total : 14 presets, dont 2 en 3D.

## Fonds

| id | Nom | Effet | Usage | Durée | Réglages (data-…) |
|---|---|---|---|---|---|
| `fond-aurore` | Fond aurore | Trois nappes floues (accent, accent secondaire, accent clair, mêlés au fond à 100, 70 et 45 % : trois valeurs même si le style n'a qu'une couleur ; 78 % du grand côté) qui s'ouvrent en décalé (M.dur, M.stagger), puis dérivent sur des ellipses de 14 % × 12 % du cadre (périodes 13 à 19 s) ; sortie à 35 % (M.easeOut). | Sous des cartes en verre (.glass, cartes 3D) : donne quelque chose à flouter | 8 s | `intensite`=0.55, `couleurs`="accent accent-2 accent-light" |
| `fond-degrade` | Fond dégradé | Dégradé de la couleur « de » (mêlée au fond à 35 %) vers « vers » (160°), à bord franc (couleur tenue jusqu'à 30 %, fond atteint à 55 %), qui tourne de 16° sur le clip ; point chaud accent secondaire qui glisse de 30 % du cadre ; entrée M.dur, sortie à 50 %. | Fond sobre avec un peu de profondeur | 8 s | `de`="accent", `vers`="bg", `angle`=160, `intensite`=35, `chaud`="accent-2" |
| `fond-grain` | Fond grain | Fond du style avec un grain de film monochrome en lumière douce (bruit fractal centré, ~2 px en 1080p, moyenne neutre : le noir reste noir) retiré 12 fois par seconde, lumière douce qui dérive de 6 % du cadre et vignette ; entrée M.dur, sortie à 50 %. | Rendu ciné / papier, casser l'aplat numérique | 8 s | `force`=0.7, `cadence`=12 |
| `fond-grille` | Fond grille | Grille de 32 px (lignes --line de 2 px en 1080p) dévoilée depuis le centre (M.dur), qui glisse d'un pas en diagonale ; une lumière d'accent la parcourt en biais (15 → 85 % du cadre) ; sortie à 40 %. | Sujets tech, interface, tutoriel | 8 s | `pas`=32, `lumiere`=true |
| `fond-halo-trame` | Fond halo + trame | Halo accent flou en bas du cadre qui monte (M.dur), respire (×1,1, période 6 s) et glisse de ±4 % ; trame de points qui dérive de 4 px/s vers le bas ; sortie à 40 %. Force du halo = --halo-strength, au moins « halo » % (25) ; points = --dot (texte à 22 % sur fond clair). | Style néon : halo accent en bas et trame de points | 8 s | `derive`=true, `halo`=25 |
| `fond-projecteur` | Fond projecteur | Faisceau neutre (texte à 16 → 0 %) et tache de lumière (11 %) tombés du haut ; allumage M.dur (faisceau 60 → 100 %), balancement ±5° (6 s), respiration ±10 % (triangle de 4 s), vignette ; sortie à 40 %. | Mettre un sujet en scène au centre, intro, titre | 8 s | `faisceau`=true |
| `fond-studio-3d` ◆ | Fond studio 3D | Cyclo Three.js couleur surface : flaque de lumière douce sur le sol qui glisse de ±0,8 (9 s), halo d'accent sur le mur qui glisse de ±0,7 (7 s), remplissage HDRI de studio ; allumage M.dur, travelling avant 0,15 u/s (≤ 0,9), arc latéral ±0,4 ; sortie à 50 %. | Fond de studio photo (cyclo) sous des objets 3D ou un titre | 8 s | `teinte`="surface", `accent`="accent" |
| `fond-uni` | Fond uni | Aplat de la couleur du style (fond, surface ou accent) avec une lumière douce qui dérive (ellipse 9 % × 7 % du cadre, période 11 s) et une vignette qui respire (60 → 100 %, triangle de 5 s) ; entrée et sortie M.dur, sortie à 40 %. | Fond neutre par défaut sous n'importe quelle animation | 8 s | `couleur`="bg", `vignette`=true, `lumiere`=true |

## Fonds animés

| id | Nom | Effet | Usage | Durée | Réglages (data-…) |
|---|---|---|---|---|---|
| `bandes-halftone` | Bandes halftone | Bandes de trame (pas 9 px, 11 rangées, points de 0,4 à 4 px de rayon en quinconce) qui traversent le cadre en 3 s chacune, réparties à intervalles égaux ; inclinaison réglable ; entrée et sortie M.dur. | Fond de plan, texture graphique, transition douce entre deux titres | 6 s | `bandes`=2, `traversee`=3, `couleur`="accent-light", `angle`=0, `pas`=9 |
| `champ-de-particules` ◆ | Champ de particules | 1 500 points (accent clair → accent secondaire) sur une sphère de rayon 2,2 qui se rassemblent (2 × M.dur), tournent à 0,22 rad/s et ondulent (±0,06) ; travelling avant 0,25 u/s (≤ 1,5) qui finit sphère entière dans le cadre (16:9 et 9:16), sortie en dilatation × 1,35 (M.easeOut). | Fond 3D vivant sous un titre, une intro, un sujet tech ou IA | 6 s | `points`=1500, `couleur`="accent-light", `couleur2`="accent-2", `taille`=0.07 |
| `fond-vivant` | Fond vivant | Aura (84 % du grand côté) qui s'ouvre (M.dur), voyage en huit (±12 % × ±8 %), respire (±12 %, 4 s) et glisse par fondu (8 s) vers l'accent secondaire mêlé au fond à 55 % (une seconde valeur, même si le style n'a qu'une couleur) ; trame de points qui descend de 8 px/s ; sortie à 35 %. | Sous tous les plans : fond jamais figé, discret | 8 s | `couleur`="accent", `teinte`="accent-2", `intensite`=0.9, `cycle`=4 |

## Lumière & overlays

| id | Nom | Effet | Usage | Durée | Réglages (data-…) |
|---|---|---|---|---|---|
| `fuite-de-lumiere` | Fuite de lumière | Nappes floues (accent clair 120 %, accent secondaire 90 % du grand côté) qui entrent par un bord (M.dur), glissent de 105 → 55 % du cadre, cœur blanc et traînée anamorphique au milieu du clip, vacillement ±12 % ; sortie M.easeOut. Calque transparent en mode écran, posé volontairement sur le texte (data-layout-allow-occlusion). | Au-dessus d'un plan : chaleur, nostalgie, passage d'une idée à l'autre, ouverture ou fin de film | 4 s | `cote`="droite", `couleur`="accent-light", `intensite`=0.85 |
| `reflet-qui-balaie` | Reflet qui balaie | Phrase de 34 px (réf. 480×270, retour à la ligne équilibré en 9:16) qui entre en 10 px et 6 px de flou (M.dur) ; reflet en biais de 105° (1,2 s, power2.inOut) puis 1 s de pause, répété ; mot clé qui s'illumine au passage et garde un halo de 6 ± 5 px qui respire ; push-in 1,2 %/s (≤ 6 %) ; sortie M.easeOut. | Mettre un mot ou une promesse en valeur, plan de fin, slogan | 4 s | `texte`="Mettez en ", `accent`="lumière", `balayage`=1.2, `pause`=1 |
| `vignette-respirante` | Vignette qui respire | Vignette elliptique (claire jusqu'à 36 % du rayon, pleine à 74 %) qui se referme (échelle 1,35 → 1, M.dur), respire (+7 %, 4 s, sine.inOut) et glisse de ±2,5 % ; sortie en s'ouvrant (M.easeOut). Noire par défaut, ou teintée (couleur = accent…). | Au-dessus d'un plan : recentrer le regard, ambiance ciné, tension douce sous une voix off | 6 s | `force`=0.6, `couleur`="", `souffle`=4 |
