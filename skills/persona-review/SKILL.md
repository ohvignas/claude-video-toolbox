---
name: persona-review
description: Revue qualité d'une vidéo par un client exigeant, image par image, notée /10 sur 10 dimensions avec preuve, puis corrigée et revue jusqu'à la note cible (8/10 minimum par défaut) et au prix visé (ex. 10 000 €). Utiliser pour toute vidéo destinée à un client ou à la publication, après /video-qa, avant /video-export. Adapté de persona-loop (MIT, ILLITH SAS).
---
# Revue persona : la vidéo vaut-elle son prix ?

`/video-qa` mesure (freeze, son, contraste). La revue persona juge : un client qui paie le prix visé regarde **chaque image** et dit ce qui ne vaut pas ce prix. Rapide, mais professionnel : outils mesurés, preuves, agents en contexte neuf.

## La boucle
1. **Persona** (agent `video-persona`, une fois par vidéo) : le client qui paie (nom, rôle, marque, ce qu'il attend pour ce prix, ses références, ce qui le fait refuser la livraison) + le spectateur cible (plateforme, patience en s, ce qu'il doit retenir). Sources citées (`PROJET.md`, `STYLE.md`, brief) ; le reste marqué `hypothèse`.
2. **Planches** : `${CLAUDE_PLUGIN_ROOT}/scripts/run frames.py <film.mp4>` → toutes les images sur des planches numérotées (n° + timecode), une clé pleine résolution toutes les 2 s, coupes et flashs détectés en pleine résolution, transitions listées. `frames.json` est l'index.
3. **Critique** (agent `video-critic`, contexte neuf) : joue le client, parcourt **toutes** les planches dans l'ordre, ouvre les clés et les pics, écoute le son par la mesure. Constats `V-n` avec n° d'image.
4. **Panel pro IA** (`scripts/gemini_review.py`, grille `grille-pro.md`) : GPT-6.3 Astra (par Codex, sans clé) ou Gemini (OpenRouter) regarde la vidéo **entière avec le son**, puis toutes les planches, et note 17 lignes au nom de quatre métiers : client, chef monteur (durée des plans, raccords, montage son, structure), réalisateur / DA (cohérence visuelle, cadrage, transitions, langage graphique, finition), social media (accroche 1,5 s, rétention, son coupé, zones sûres, appel à l'action). Notes sur la **qualité** (8 = pro solide accepté sans retouche), constats `G-n` avec timecode et correction chiffrée. C'est le seul relecteur qui entend le son et voit le mouvement réel. Chaque bloquant et majeur est vérifié à l'image à ± 1 s avant correction : un modèle peut se tromper de timecode.
5. **Note** (agent `video-scorer`, contexte neuf, n'a ni construit ni critiqué) : 10 dimensions /10 avec preuve, note globale = la plus faible, verdict prix.
6. **Corriger par passages** (`scripts/run passages.py`), jamais en refaisant tout le film. Voir « Les passages ».
7. **Leçon** : un constat confirmé qui vaudrait pour d'autres vidéos devient une règle chiffrée d'une ligne dans le `STYLE.md` du client ou la mémoire, après accord de l'utilisateur. Le même défaut ne doit pas revenir.
8. **Un seul rendu complet**, quand `passages.py etat` l'autorise. Puis `/video-qa` et un contrôle des seuls plans corrigés dans le film rendu. Pas de nouvelle critique générale. Arrêt : cible atteinte, ou 4 passages faits, ou un passage inutile : statut honnête, et l'utilisateur décide de ce qui reste.

## Les passages
4 au plus par vidéo, comptés par le script : le compteur ne repart pas après un rendu.
1. `passages.py defauts liste.json` : tous les constats confirmés des juges, chacun avec son plan, sa gravité et sa correction exacte.
2. `passages.py ouvrir` : donne les seuls plans avec un bloquant ou un majeur. Le constructeur corrige **tous** ces défauts d'un coup ; il ne touche pas aux plans validés. Les mineurs se corrigent en même temps s'ils sont dans ces plans.
3. `passages.py planches` : images de ces plans, sans rendu. Mouvement à juger : `rendu.py plan --start --end`.
4. Un agent neuf regarde les planches et écrit `validation.json` : résolu ou non, avec la preuve, et tout défaut créé par la correction.
5. `passages.py clore validation.json` : le passage est utile s'il reste moins de bloquants, ou autant de bloquants et moins de majeurs. Inutile : arrêt.
`rendu.py` refuse le film entier tant qu'un plan bloque, et un second rendu final sans passage entre les deux. Un défaut que l'utilisateur garde : `passages.py accepter <id> "<raison>"`.

## Revue du storyboard (avant le montage)
Corriger un plan prend une minute, corriger un film rendu une heure. Un agent neuf reçoit `persona.md`, `plans.json`, le storyboard et une image par plan, sans explication du constructeur.
- Il note les dimensions 1 à 7 et 9 ; son : seulement les `sons` prévus ; finition : `N/A (pas de rendu)`.
- Pour chaque plan sous 8 : le défaut, puis la correction exacte (technique, texte, instant, taille).
- Un plan sans image ne se note pas : le storyboard est renvoyé.
- Il signale toute diapositive : texte seul, cartes alignées, sujet petit, technique répétée.
- Cible 8 partout, 2 tours au plus, puis montrer à l'utilisateur ce qui reste.
Fichier : `4-controle/revue-storyboard/tour-N.md`. Un constat qui vaut pour d'autres vidéos devient une règle de `plans.py` ou de `STYLE.md`.

## Grille (/10 chacune)
| # | Dimension | Preuve type |
|---|---|---|
| 1 | Accroche (0-3 s) | planche 1, ce que le spectateur comprend à 1,5 s |
| 2 | Message et promesse | phrase que le persona retient, image où elle apparaît |
| 3 | Rythme et montage | durée des plans (frames.json), coupes, respirations |
| 4 | Mouvement et transitions | courbes vues image par image, transitions, figés non voulus (`motion_graph.py`) |
| 5 | Typographie et lisibilité | taille px, contraste mesuré, temps de lecture ≥ 0,3 s/mot, collisions |
| 6 | Image et composition | cadrage, hiérarchie, zones sûres, défauts des plans IA (mains, visages, faux texte) |
| 7 | Marque et style | `style.py check-video`, palette, police, logo à sa place |
| 8 | Son | LUFS, true peak, voix/musique, synchro texte-voix (± 0,1 s) |
| 9 | Texte et sous-titres | orthographe, doublons texte/sous-titres, synchro |
| 10 | Finition et valeur perçue | flash, image parasite, artefacts, export ; « ça fait agence à ce prix ? » |

Ancres : 10 aucun constat · **8 seulement des mineurs** · 6 au moins un majeur · 4 un bloquant · 2 inutilisable · `N/A (raison)` si non testable. Globale = minimum ; moyenne pour info. Cible par défaut : 8 partout.

Gravité : **bloquant** (refus de livraison : faute, flash, texte illisible, logo faux), **majeur** (se voit au premier visionnage à ce prix : saut, collision, plan IA raté, rythme mou), **mineur** (se voit image par image seulement).

## Règles de preuve
- Pas de note, pas de constat sans preuve : n° d'image + planche, clé ou pic, valeur mesurée, ligne de commande.
- Une hausse de note exige une preuve nouvelle, sur les planches du passage ou sur le rendu final.
- Statuts : `PROUVÉ`, `NON PROUVÉ` (ce qui manque), `BLOQUÉ` (ce qui casse, ce qui a été essayé, hypothèse).
- Le verdict prix est un « oui / non » argumenté par les constats restants, jamais un adjectif.

## Garde-fous
- **Contexte neuf** : critique et noteur ne construisent pas, ne corrigent pas, ne lisent pas l'historique du constructeur.
- **Budget** : 4 passages de correction au plus, chacun doit améliorer le film (`passages.py`).
- **Génération payante** : si une correction exige de régénérer un plan IA, montrer modèles et prix, l'utilisateur choisit.
- **Vitesse** : planches 48 images, une seule lecture par planche ; pleine résolution seulement pour les clés, pics et images suspectes.

## Sortie (dans le projet)
```
4-controle/revue-persona/
  persona.md
  iteration-1/ critique.md  notes.md  (planches dans 4-controle/revue-<film>/)
4-controle/passages/
  etat.json   1/ … 4/ plan-<id>.jpg  validation.json
4-controle/revue-ia/
  iter-N/ review.md  review.json (notes, constats G-n, coût)   frames/ proxy
  corrections.md
  synthese.md   tableau des notes par itération, constats restants, statut honnête
```
Modèles : `templates/` à côté de ce fichier.
