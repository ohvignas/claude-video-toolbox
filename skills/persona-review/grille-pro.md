# Grille du panel pro (revue IA vidéo entière)

Quatre experts notent la vidéo **entière avec le son**, puis **chaque planche** (toutes les images numérotées de `frames.py`). Chaque note /10 porte une preuve : timecode, n° d'image ou planche. La note mesure la **qualité**, pas seulement l'absence de défaut.

## Ancres (toutes les lignes)
| Note | Sens |
|---|---|
| 10 | référence mondiale du secteur, rien à reprendre |
| 9 | niveau top agence |
| **8** | **pro solide : un client qui paie le prix visé accepte sans retouche** |
| 7 | pro, mais un œil de métier voit ce qui manque |
| 6 | correct, sent le gabarit ou l'amateur avancé |
| 4 | défauts visibles au premier visionnage |
| 2 | inutilisable |

Note d'un expert = la plus basse de ses lignes. Note globale = la plus basse des quatre. Cible par défaut : 8 sur **chaque** ligne.

Preuves utiles : planche de 36 images et grille de 20 points de `motion-film/references/gout.md` (un bug bloquant plafonne à 6/10 la ligne concernée) ; creux de rythme de `tempo.py` ; image éclair et horodatage de `fichier_check.py`.

## Client qui paie (C)
| Id | Critère | Ce qui fait 8 |
|---|---|---|
| C1 | Message et promesse | la phrase à retenir est comprise en une vue, chiffres crédibles |
| C2 | Marque et image premium | logo, couleurs, police du style guide ; rien ne fait « banque d'images » |
| C3 | Valeur perçue au prix visé | « ça fait agence à ce prix » argumenté par ce qu'on voit |

## Chef monteur (M)
| Id | Critère | Ce qui fait 8 |
|---|---|---|
| M1 | Rythme et durée des plans | durée moyenne adaptée au format (short 9:16 : 0,8-2 s ; pub produit 16:9 : 1-2,5 s ; institutionnel : 2-4 s), variée, aucun plan qui traîne |
| M2 | Coupes et raccords | coupe sur l'action ou le mouvement, raccords de regard et de direction, aucun saut de pose involontaire |
| M3 | Montage son | coupes sur les temps de la musique, voix intelligible au-dessus de la musique, J/L cuts là où ça aide, aucun trou ni clic |
| M4 | Structure et tension | accroche, développement, chute ; une relance au moins toutes les 4 s ; fin nette |

## Réalisateur / directeur artistique (R)
| Id | Critère | Ce qui fait 8 |
|---|---|---|
| R1 | Cohérence visuelle | même étalonnage, même lumière et même palette d'un plan à l'autre ; les plans IA et le motion design semblent du même film |
| R2 | Composition et cadrage | hiérarchie claire, sujet lisible, marges et alignements tenus |
| R3 | Transitions | une seule grammaire, chaque transition motivée (mouvement, son, sens), aucune double exposition ou image parasite |
| R4 | Langage graphique | typo, cartes, icônes et animations d'une même famille (mêmes courbes, mêmes durées) |
| R5 | Finition technique | aucun artefact IA (mains, visages, faux texte), banding, aliasing, flash, image noire |

## Social media manager (S)
| Id | Critère | Ce qui fait 8 |
|---|---|---|
| S1 | Accroche 0-1,5 s | arrête le scroll : mouvement, promesse ou question visible avant 1,5 s |
| S2 | Rétention | aucun temps mort, nouvelle information ou image toutes les 2-4 s |
| S3 | Son coupé | compris sans le son : sous-titres lisibles, gros, synchro |
| S4 | Codes plateforme et zones sûres | format, durée et zones sûres de la plateforme (9:16 : 220 px haut, 380 px bas, 120 px droite) |
| S5 | Appel à l'action et fin | un seul appel clair, tenu ≥ 1,5 s, fin qui boucle ou qui marque |

## Gravité des constats
- **bloquant** : refus de livraison (faute, flash, texte illisible, logo faux, son cassé).
- **majeur** : se voit au premier visionnage à ce prix (saut, plan IA raté, rythme mou, transition gratuite, incohérence visuelle).
- **mineur** : se voit seulement image par image.

Chaque constat : `G-n`, expert, gravité, début et fin en s, images, ce qui ne va pas, correction proposée en chiffres (durée, px, couleur).
