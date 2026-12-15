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
6. **Plan de correction** : le constructeur (jamais le critique ni le noteur) corrige les `V-n` et `G-n` par gravité, rerend (`--workers 1`, un rendu à la fois), relance `/video-qa`.
7. **Leçon** : un constat confirmé qui vaudrait pour d'autres vidéos devient une règle chiffrée d'une ligne dans le `STYLE.md` du client ou la mémoire, après accord de l'utilisateur. Le même défaut ne doit pas revenir.
8. Retour à 2 sur le nouveau rendu. Arrêt : cible atteinte sur **chaque** ligne des deux grilles (noteur et panel IA) + deux verdicts prix « oui » ; ou plafond d'itérations ; ou `BLOQUÉ` honnête.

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
- Une hausse de note entre deux itérations exige une preuve nouvelle sur le nouveau rendu.
- Statuts : `PROUVÉ`, `NON PROUVÉ` (ce qui manque), `BLOQUÉ` (ce qui casse, ce qui a été essayé, hypothèse).
- Le verdict prix est un « oui / non » argumenté par les constats restants, jamais un adjectif.

## Garde-fous
- **Contexte neuf** : critique et noteur ne construisent pas, ne corrigent pas, ne lisent pas l'historique du constructeur.
- **Budget** : 3 itérations par défaut, 5 max. Même constat qui survit 3 itérations, ou aucune hausse en 2 → `BLOQUÉ`.
- **Génération payante** : si une correction exige de régénérer un plan IA, montrer modèles et prix, l'utilisateur choisit.
- **Vitesse** : planches 48 images, une seule lecture par planche ; pleine résolution seulement pour les clés, pics et images suspectes.

## Sortie (dans le projet)
```
4-controle/revue-persona/
  persona.md
  iteration-1/ critique.md  notes.md  corrections.md  (planches dans 4-controle/revue-<film>/)
  iteration-2/ ...
4-controle/revue-ia/
  iter-N/ review.md  review.json (notes, constats G-n, coût)   frames/ proxy
  corrections.md
  synthese.md   tableau des notes par itération, constats restants, statut honnête
```
Modèles : `templates/` à côté de ce fichier.
