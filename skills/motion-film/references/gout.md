# Goût : ce qui sépare un film premium d'un film généré

Adapté de Cinetic (Leon Lin, licence MIT, voir `THIRD_PARTY.md`), traduit et recalé sur HyperFrames. Un film généré se reconnaît en 2 secondes, même muet, même en planche contact : les défauts sont des réglages par défaut. Ce guide liste les interdits, les qualités qui les remplacent et une grille de 20 points à passer **avant** le rendu final (planche de 36 images : `scripts/run frames.py`).

Cinq choses ne passent jamais : étiquettes en capitales monospace, petit texte « kicker » au-dessus d'un titre, couleur négligée (plus d'un accent, teintes hors teinte, ponctuation colorée), le look « app IA » générique (dégradé violet-bleu, mode sombre à texte gris, orbe lumineux, étincelle pour « IA », verre partout), une serif choisie au hasard.
Le défaut inverse existe aussi : un film propre, calme, sans histoire, avec une UI générique et des images vides fait cheap. La richesse n'est jamais « plus d'informations à la fois » : c'est du métier, de la profondeur et du détail dans **la seule chose** à l'écran.

## Interdits (chacun se voit au premier coup d'œil)
- Pas de tremblement d'écran, même léger à l'atterrissage. Pas de flash d'écran pour cacher une coupe.
- Un texte ne sort jamais en fondu en montant. Sorties admises : coupe sèche, balayage par ce qui arrive, masque qui se ferme, poussé dehors.
- Pas de lettres qui démarrent espacées puis se resserrent.
- Pas de point final animé ni de ponctuation transformée en objet ; un énoncé s'arrête sans point sauf si la phrase l'exige.
- Frappe au clavier à vitesse crédible jusqu'au bout (15 à 18 caractères par seconde) : jamais un début lent puis le reste d'un coup. Manque de temps : montrer un début déjà tapé.
- Chiffres qui défilent : nets, par chiffres entiers, ni flou ni pixels, aucun chiffre coupé en cours de roulement sur une image tenue.
- Un tournant ou une promesse se montre par un **événement dans une vraie surface**, jamais un titre seul sur un fond vide ni le texte d'une carte remplacé sur place.
- Pas de dégradé pâle en fond ni de fond sombre à halo : un fond = une couleur plate propre, une vraie image, ou une scène dessinée audacieuse. Pas de vignette, pas de grain sur un aplat.
- Rien de trop rapide pour être suivi : le spectateur peut dire ce qui s'est passé à chaque temps ; aucun geste répété plus de 2 fois.
- Couleur seulement avec un sens ; le fond ou l'accent ne changent que quand l'histoire change de lieu ou d'état, toute l'image d'un coup.
- Aucun son de cloche, carillon, verre, pièce, jingle, aucun effet sur la fin : musique seule (skill `sound-design`).
- Pas de photo de stock en papier peint, pas de carte posée sur une photo, pas de logo sur une plaque.
- Pas de mouvement qui s'arrête net, démarre d'un coup ou avance par pixels entiers ; pas de tenue morte ; pas d'écran couvert de petits textes.
- Autres produits : seulement leur vraie marque, en couleur, ou une reconstruction fidèle de leur vrai écran. Jamais une silhouette d'une couleur ni un faux grossier d'un produit connu.

## Les défauts (à éviter tous)
**Image** : aucun sujet qui domine (titre, liste, calque flou, UI rognée, pastille qui se disputent l'œil) ; texte en brouillard (copies floues, fantômes, mur de lignes pâles, code illisible plein écran, légendes minuscules) ; cadrages qui ressemblent à des erreurs (ligne ou UI coupée sur 2-3 bords, mot coupé au milieu) ; texte sous 30 px.
**Mouvement** : tout en ressort, tout en fondu, même mise en page plan après plan, raccord sans rien de porté, changement de couleur sans raison, fondu enchaîné entre deux scènes.
**Structure** : une liste de fonctionnalités « il fait A, B et C » au lieu d'une histoire ; 3 cartes identiques qui apparaissent une à une ; deux démos sans lien.

## Les qualités (à avoir toutes)
1. **Une histoire, un concept, enchaînés** : racontable en une phrase avec « jusqu'à ce que », « puis », « donc » ; chaque temps est causé par le précédent (`grammaire-film.md`).
2. **Une chose à la fois, un monde dessiné** : un sujet et une chose à lire par plan ; interface = un composant, grand, construit par étapes ; texte et sujet à 8 % ou plus des bords.
3. **Un monde tenu strictement** : un système de fond, une palette (un accent, sur un dixième de l'image au plus), une sans pour les énoncés, de la mono seulement pour le code et les données, une famille de matières sous une seule direction de lumière. Trente images, un seul tournage.
4. **Le produit est vrai** : UI soignée comme un produit livré, données plausibles et nommées aux chiffres irréguliers, vrais logos en couleur, changements d'état qui portent l'histoire.
5. **Les raccords portent le sujet** (ou coupe sèche sur un événement musical) ; presque aucun fondu.
6. **Mouvement lisse, exponentiel** : l'arrivée met l'essentiel du trajet dans les premières images puis se pose longuement ; départ de l'immobile en entrée-sortie douce ; zoom à rapport constant ; deux mouvements qui se suivent se rejoignent sans angle ; ressorts sans rebond sauf objet joueur ; la caméra freine sans rebond.
7. **Deux horloges** : un contenu numérique par nature (mosaïque de pixels, spinner) peut « marcher » par pas ; position, échelle et caméra jamais.
8. **Toujours en mouvement** : un résultat ou une ligne est tenu le temps d'être lu, et pendant la tenue il bouge (dérive, poussée, respiration). La fin est le seul repos.
9. **Une décision de typographie** : une ligne nécessaire tient sur une rangée centrée avec de l'air ; sans régulière ou medium ; tailles de contrôles natifs préservées.
10. **Des effets qui ont un métier** : lueur et verre une fois par plan au plus, sur l'accent ; flou seulement sur les images rapides et sur des formes, jamais sur du texte.
11. **Un son dessiné** : ouverture calme, musique sur le premier mot, effets rares, secs, transitoires sur l'image, silence avant le coup, aucun effet sur la fin, dernière demi-seconde muette.
12. **Un texte que dirait une personne** : 2 à 6 mots à l'écran (titres : 2 à 4), noms concrets, le vocabulaire réel du produit.

## Corrections types
| Symptôme sur la planche | Correction |
|---|---|
| pas d'histoire | écrire les 5 lignes (`grammaire-film.md`), reconstruire les temps |
| image vide ou plate | dessiner le monde : surface détaillée du produit, objet éclairé, calques en profondeur ; jamais une photo de stock ni une carte pour remplir |
| écran dense | un composant, grand, par étapes ; un chiffre ou une promesse dans son propre plan |
| mouvement qui saccade, stoppe ou saute | reconstruire sur courbes exponentielles à longue queue ; mesurer avec `motion_graph.py` |
| UI générique | noms, états, petites icônes, marges égales, contexte d'appli réels |
| aucun sujet qui domine | choisir la chose à lire ; le reste derrière par échelle, flou de plan ou profondeur, ou lui donner son propre plan |
| texte derrière ou autour d'un énoncé | le supprimer ; la ligne va sur un aplat, une zone calme d'une image, ou à côté de son objet |
| ligne coupée par le cadre | la rentrer dans la zone sûre, la raccourcir |
| un temps ressemble à une diapositive | trouver ce que le précédent peut lui passer (objet, mot, direction, forme) ; refaire le raccord |
| fondu enchaîné entre deux scènes | un raccord qui porte le sujet, ou une coupe sèche sur un temps musical |
| cartes de fonctionnalités identiques | en faire des chapitres : un pivot et des plongées, ou un artefact qui traverse chaque verbe |
| tenue figée (9 images ou plus) | une lente dérive dirigée (0,8 % sur 20 images, un souffle) si on lit ; couper si rien n'est lu |
| le texte apparaît en fondu | coupe, échange, décodage ou montée masquée ; fondu de 2 à 4 images seulement à l'intérieur des mots |
| tout rebondit | ressorts sans rebond ou `power3.out` / `power2.inOut` sur cartes et caméra ; une seule famille de « pop » |
| typographie de gabarit | une sans, graisse 430-550, casse de phrase, taille selon le nombre de mots, centrée ou à côté de son objet ; ni kicker ni capitales |
| palette « IA » ou chaude par habitude | partir de la marque ; accent inventé = teinte de l'objet du produit, hors de l'arc jaune-orange-rouge par défaut ; blanc neutre ou froid, ou ton profond de la teinte de l'accent |
| 3D plate ou cheap | `softStudio`, bords biseautés, matière mate ou dépolie, ombre de contact douce, une seule direction de lumière |
| son « collé » | mesurer l'avance (`sons.py`), retirer la moitié des effets, aucun sur la fin, souffles avant les coups, kick 2 images après la coupe |

Quand on demande une retouche (à soi-même ou à un autre agent), nommer **l'image, le problème, le changement permis et ce qui ne doit pas bouger** : sinon des parties sans rapport sont « améliorées ».

## Grille de planche contact : 20 points
Faire deux planches avant tout rendu final : une **vue d'ensemble** (36 images réparties, `frames.py`) et une **planche des temps** (une image par temps à son moment fort + première et dernière image de chaque raccord). Le mouvement se juge sur des bandes d'un brouillon, pas sur la planche. Chaque point vaut 0 ou 1. **17-20 : passer à la finition. 13-16 : corriger les points en échec, refaire la planche. 12 ou moins : restructurer avant de toucher au mouvement.** Le rendu et `motion-qa` d'abord : ils mesurent les pixels (rythme, tenues, images vides) ; leurs chiffres informent, ce ne sont pas des cibles.
Un **bug bloquant** ouvert plafonne la note à 14 et le film ne part pas : texte coupé par le cadre, deux textes superposés, plaque vide sans son texte, saut d'une image, ancienne scène visible autour de la nouvelle, chiffre coupé.

| # | Point | Réussi quand |
|---|---|---|
| 1 | Un sujet dominant | dans 80 % des images un élément est clairement le sujet (le plus clair, le plus contrasté) |
| 2 | Une chose, dessinée | un sujet et une chose à lire par plan, dans un monde dessiné ; interface = un composant, texte ≥ 30 px |
| 3 | Cadrages propres | vérifié sur images pleine taille et raccords ; chaque étiquette essentielle intacte, au repos et au contact |
| 4 | Lisible ou absent | aucun texte flou, fantôme ou fané derrière un énoncé ; pas de mur de lignes illisibles |
| 5 | Fonds propres | aplat, vraie image ou scène audacieuse ; ni dégradé pâle, ni halo, ni vignette, ni bandes de couleur |
| 6 | Lumière et matière | une direction de lumière ; ombres douces en couches et de contact ; flou de plan sur les formes seulement ; lueur et verre une fois par plan |
| 7 | Couleur | un accent, avec sens, ≤ un dixième de l'image ; pas d'objet qui devient accent sans raison ; pas de ponctuation colorée |
| 8 | Soin de l'UI | conçue comme un produit livré : contexte d'appli, densité dans le composant, vrais noms et données, états, icônes, marges égales, un seul rayon d'angle |
| 9 | Marques | la marque du produit a une idée et une finition ; logos partenaires vrais ; pas le gabarit glyphe + mot + petite ligne |
| 10 | Typographie | énoncés dimensionnés au nombre de mots, aucun mot sous 64 px, contraste 7:1 avec le fond, casse de phrase ; étiquettes utiles ≥ 40 px |
| 11 | Une histoire, un monde | les 5 lignes existent ; le test « jusqu'à ce que / puis / donc » passe ; une image d'ouverture revient changée |
| 12 | Une première image qui a une idée | l'image 0 est déjà le sujet du concept en mouvement ; le produit ou son artefact est à l'écran avant 5 s |
| 13 | Raccords | sur les images de raccord, chaque cellule propre ; chaque raccord porte le sujet (≥ un sixième de la hauteur) ou est une coupe sèche sur un temps musical ; le cadre est couvert à chaque bascule |
| 14 | Lisse et toujours en mouvement | ni saut, ni arrêt net, ni départ brutal, ni pas entiers ; aucune tenue figée de plus de 15 images |
| 15 | Gestes forts et variés | un geste dessiné tous les 3-4 s, reliés ; pas d'entrée plus de 2 fois ; une famille de dépassement ; ni flash ni tremblement |
| 16 | Rythme | chaque tenue est lue et bouge ; temps moyen 1,4-2,2 s ; d'abord une chose, puis plus, puis beaucoup |
| 17 | Variété des compositions | deux temps voisins n'ont pas la même composition ; au moins 4 compositions ; le fond change avec l'histoire |
| 18 | La caméra va à l'événement | un cadre tenu porte un grand changement toutes les ~0,7 s ; la caméra suit l'action, puis tient pendant que la personne agit |
| 19 | Le résultat et le spectacle | le vrai résultat du produit remplit l'image ; le moment le plus clair a le temps d'être lu et se comprend sans le son |
| 20 | Une fin adaptée au format | la fin que permet le format (`formats-courts.md`) ; promesse lisible pendant son temps de lecture ; la marque naît d'un objet à l'écran, 2,5 s au plus |

Trois chiffres à noter pour chaque film, ils attrapent la plupart des problèmes : **durée moyenne d'un temps** (1,4-2,2 s), **coupes sèches contre raccords portés** (coupes sèches sur le tournant, le second tournant et l'entrée dans la marque ; ailleurs sur un événement musical ; jamais deux de suite), **images qui bougent de plus de 10 px par image à chaque coupe** (toutes sauf celle qui entre dans la fin).
Avant le final, répondre en une ligne : quelle image est l'**affiche** (une image travaillée, pas une ligne centrée), quelle est **la matière ou l'image unique** du film, où est le **contraste d'échelle**, quelle est **l'histoire en une phrase**. Une réponse manque : le film n'est pas prêt, quelle que soit la note.

## Passe de finition
Un film n'est pas fini à la première coupe, et son mouvement prend le plus de temps. Au moins **deux passes de mouvement** avant les passes de bugs : lister chaque raccord et chaque entrée avec sa première image et sa durée ; vérifier que chacun est exponentiel, sans coin ni arrêt ; rendre en brouillon ; regarder les bandes. Un mouvement seulement correct paraît anguleux et traînant. Puis passes de bugs : une passe par type (texte coupé, superposition, saut d'une image, fond), jamais « tout d'un coup ».
