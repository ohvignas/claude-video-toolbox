# Formats : quand le film n'est pas un film de lancement

Adapté de Cinetic (Leon Lin, licence MIT, voir `THIRD_PARTY.md`). Fixer le format dans le brief **d'abord** : il décide de la durée, des sections et de la fin.

Ce qui ne change jamais : une histoire suivable (même une signature de logo a un besoin et un dénouement en une image), un sujet dominant dans une image riche, texte lisible ou absent, fonds propres, règles de palette, raccords qui portent le sujet, aucun fondu enchaîné, aucune tenue sans rien à lire avant la fin, tailles et contrastes lisibles, vraies marques, images seulement si elles passent la barre, son sous licence, liste d'interdits de `gout.md`.

| Format | Durée | Fin |
|---|---|---|
| Film de lancement | 30-45 s, 60 s au plus (15-20 s seulement sur demande) | marque ≤ 2,5 s ; promesse + marque ≤ un cinquième du film (3,5 s sous 18 s) |
| Film de fonction | 20-30 s | comme un lancement |
| Mise à jour | 8-20 s | le nom en petit avec l'appel à l'action, ou le produit qui continue de tourner |
| Boucle | 4-12 s | aucune : la dernière image est la première |
| Signature de logo | 3-5 s (7 max) | la marque est le film |
| Teaser vertical | 8-15 s | le nom et une date ou l'appel à l'action |
| Explicatif | 45-90 s (30 s en version courte) | carton de fin de 3-4 s avec l'appel à l'action |
| Film de marque | 25-50 s | carton de fin calme de 3-4 s |
| Générique de série | 5-20 s | titre fixe, le seul format dont la dernière seconde peut tenir immobile |

## Boucle
Héros de page d'accueil qui tourne à côté du titre de la page.
- **4-12 s.** En cases, chaque case boucle une action avec sa période, et **chaque période divise la durée de la boucle** (12 s : cases de 3 et 4 s ; 10 s : cases de 2 et 5 s).
- **Pas de sections** : une action et son résultat par case, ou un cycle qui se réinitialise par sa forme (le résultat se replie dans l'entrée). Les cases se relaient : la dernière image d'une est la première d'une autre.
- **Sans couture** : rendre les images 0 à N-1 (jamais N : image doublée = saccade). Tout mouvement périodique a une période qui divise N ; un bruit est échantillonné sur un cercle pour revenir à son départ ; un cycle constant (rotation, défilement) tourne à vitesse **constante** à travers la couture, sans ralentir. Vérifier : images N-1, 0, 1 côte à côte ; `scripts/run seam_check.py`.
- **Différent d'un lancement** : ni accroche, ni problème, ni promesse, ni marque, ni musique ; texte petit et rare, lisible à moitié taille ; ni flash ni coupe dure de fond (en boucle, ça se lit comme un bug).
- **Livrer** : MP4 H.264 muet et WebM, 1080p au plus, ~5 Mo, plus une image d'affiche.

## Signature de logo
- **3-5 s** (7 si elle ouvre une vidéo plus longue), 4-6 étapes, une coupe sèche au plus.
- Sections : la primitive (0-0,8 s) → construction (objet, géométrie, marque, mot : 0,5-0,8 s chacun) → tenue de 0,5-1,5 s → sortie facultative (un étirement, une poussée) ou un coup d'œil de 1-2 s sur le produit.
- La marque est le sujet dès l'image 0 ; pas d'UI sauf ce coup d'œil ; les traits de construction peuvent être la signature ; un seul coup de son et sa queue, ou le silence ; flou de mouvement sur les images rapides ; pas de second logo. La marque inventée doit avoir une idée.

## Teaser vertical
- **8-15 s en 1080×1920.** Sections : accroche à l'image 0 (un mot ou l'objet déjà en mouvement, lisible sans le son) → 2-4 temps d'une seule idée → **laisser deviner** (montrer un aperçu, une silhouette, un chiffre, pas le produit entier) → le nom et une date ou l'appel à l'action.
- Sous-titres actifs (la plupart regardent muet), compositions empilées, lignes de 2-3 mots, sujet et texte hors des **12 % du haut et 20 % du bas** (`hf check --safe-zone reels|tiktok|shorts`), coupes sur le temps. Un seul concept, jamais un lancement écrasé dans un cadre haut.
- Il finit sur le nom et la date, tenus le temps de leur lecture ; il n'a pas à boucler (la boucle sans couture est la règle du format Boucle).
- Sous 15 s, chaque ligne garde son temps de lecture (mots ÷ 3 + 0,5 s) : si ça ne tient pas, les mots cèdent (moins de sous-titres, 2-3 mots, promesse réduite à son nom et son verbe), jamais les tenues.

## Mise à jour
Pour des gens qui utilisent déjà le produit. **8-20 s.** Le nom et la version avant 2 s (la mise à jour est la nouvelle) → 2-4 changements, chacun une action et son résultat sur la vraie UI, chaque résultat passe au suivant → le produit qui continue de tourner, ou le nom en petit avec « Disponible aujourd'hui » ou l'adresse. Pas d'acte « problème » ; le numéro de version est le seul chiffre animé pour lui-même ; le changement se voit **en grand** une fois.

## Explicatif
- **45-90 s** (30 s en version courte) ; voix fournie par l'utilisateur, ou sous-titres qui se lisent comme une voix (130-150 mots parlés par minute).
- Sections : prémisse 15-25 % (une question ou la douleur) → ce que c'est (le nom et une ligne) → comment ça marche en 3 étapes sur **un seul canevas d'UI sous une seule caméra** (le temps de frappe caché dans des zooms) → preuve (un graphique, l'échelle) → une promesse → carton de fin de 3-4 s avec l'appel à l'action.
- Les mots à l'écran **sont** les mots dits, construits mot à mot ; une seule construction de texte, variée toutes les ~20 s pour ne pas devenir mécanique ; l'acte de démo va plus lentement (temps de 3-4 s) que la prémisse (1-1,5 s) ; chaque zoom part d'une image de contexte avec un repère commun ; la musique baisse 5-10 s avant la grande révélation.

## Film de marque
Refonte, entreprise ou recrutement. **25-50 s**, 3-6 lignes de conviction. Une ligne sur son fond dessiné (ou la photo de la marque) → l'identité dans le monde (enseigne, imprimé, écrans construits, photos de la marque dans un seul étalonnage, ou un monde 3D éclairé) → le produit une fois au plus → la conviction complétée → carton de fin calme de 3-4 s qui rampe encore. Moins de plans, plus longs (temps de 1,5-3 s) ; le choix subtil et inattendu bat le chargé ; pas de rangée « spectacle » obligatoire.

## Générique de série
Titre d'un rendez-vous récurrent (épisode, podcast, conférences). **5-20 s**, une seule caméra, titre construit avec la matière de l'épisode (objet, mots, lieu). Le même générique passe à chaque épisode : ni promesse ni date. Une phrase musicale coupée pour finir sur son temps fort. Il finit sur un titre fixe d'où l'épisode démarre.
