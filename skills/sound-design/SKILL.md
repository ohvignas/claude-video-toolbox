---
name: sound-design
description: Placer le son sur l'image d'une vidéo motion (effets secs, musique, silences, niveaux, calage sur le tempo, crédits des sons libres). Utiliser dès qu'on ajoute de la musique ou des bruitages, qu'on cale des coupes sur un tempo, qu'on choisit un son libre de droits, ou qu'un film « sonne collé ».
---

# Dessiner le son

Adapté de Cinetic (Leon Lin, licence MIT, `THIRD_PARTY.md`) : les chiffres viennent de mesures sur des films de lancement de studios de premier plan. Le catalogue de sons et de musiques libres est dans `references/sons-libres.json` (liens, jamais l'audio). Outil : `${CLAUDE_PLUGIN_ROOT}/scripts/run sons.py` (liste, musique, prendre, grille, mesure). Voix off et clones : skill `elevenlabs` ; musique ou bruitages générés : `elevenlabs-music`, `elevenlabs-sound-effects`.

## Principes
1. **Une palette moderne et propre est sèche.** Chaque effet est un court transitoire sans hauteur : un clic, un tic, un tapotement, une tranche de papier, un froissement de tissu. Rien ne sonne, ne chante, ne gonfle. Un son est ce que ferait l'objet de l'image : jamais un pas comme impact d'interface (on croit entendre quelqu'un marcher), un pas seulement pour des pieds à l'écran, jamais un souffle d'air (un balayage ressemble à une bande-annonce).
2. **Le transitoire tombe sur l'image.** L'attaque d'un son, pas le début du fichier, se pose sur l'événement visuel (`avance` = `lead_ms` du catalogue ; un whoosh aligné au pic pose son point fort). Ne jamais retarder l'image pour réparer le son.
3. **Moins et plus bas.** Sonoriser les événements qui portent un sens (un appui, un atterrissage, le seul grand coup) ; laisser muets les mouvements courants, la plupart des coupes et chaque répétition d'une série. Un effet est quelques dB au-dessus du lit, jamais par-dessus.
4. **La musique fait les grands moments.** Un souffle de silence avant le grand coup puis le lit qui revient : c'est le coup. Dessous, au plus un tapotement mat. Le plus grand moment n'est jamais l'effet le plus fort. Le **tournant** de l'histoire est porté par la montée ou le changement de registre de la musique, **sans whoosh**.
5. **La fin est de la musique seule.** Aucun effet sous le dernier mot, la marque, le mot-marque ou l'adresse.
6. **Le lit va avec la température du film.** Film chaleureux ou calme : lit clairsemé, percussions douces ou aucune, pas de kick à chaque temps. Un lit sans aucun passage calme est un pouls sous chaque temps : choisir une autre piste.
7. **Jamais muet par accident.** Un film dont le code joue des sons et dont le fichier est muet a perdu son son en route (une partie rendue sans audio, des parties jointes sans piste) : `sons.py mesure` l'attrape. Un film voulu muet le dit.

## La palette, mesurée
| Mesure | Films de lancement de référence | Règle |
|---|---|---|
| effets à hauteur (cloche, carillon, verre, pièce, notification) | aucun trouvé | **jamais** |
| durée d'un événement sec (du pic à −30 dB) | médiane 90 ms, 90 % sous 175 ms | effets de 60 à 180 ms ; queue de whoosh < 400 ms ; rien de plus long |
| niveau d'un effet sur le lit | médiane +6 dB, 75 % sous +8,5 dB, 90 % sous +11,5 dB | effets d'UI +3 à +9 dB ; le seul grand coup +12 dB au plus ; jamais plus de +14 dB |
| brillance (centroïde) | ~1 kHz dans le mix, 2-3 kHz seul | clics et tics 1-4 kHz seuls ; rien de brillant et long (> 3 kHz et > 400 ms) |
| événements audibles hors musique par seconde | médiane 1,5 (borne haute) | environ **un par seconde** en moyenne ; une frappe peut se regrouper, puis silence |
| la dernière seconde | ~6,7 dB sous le niveau moyen ; près de la moitié sans aucun effet | musique seule ; le lit s'éteint ou se fond |
L'absence de cloches est le résultat solide ; le débit d'événements est une borne haute (les débuts de notes de la musique comptent comme événements).

## Règles dures
- **Jamais** : cloche, carillon, verre, pièce, ding, scintillement, notification, jingle de réussite, kalimba, note de guitare, bulle, bloop. Une confirmation est le changement d'état visible, avec un clic sec au plus.
- **Jamais de bruit de bande-annonce** : ni inversé, ni riser, ni sub avec longue queue, ni braam, ni whoosh « cinématique », ni rembobinage, ni tambours d'horreur. Un film de produit n'est pas une bande-annonce.
- **Aucun effet sur la fin** (du mot de la promesse à l'adresse).
- Aucun effet sous un tremblement d'écran ou un flash (qui n'ont rien à faire à l'image non plus).
- Aucun pas ni souffle d'air dans un événement d'interface ou un raccord ; **aucun whoosh sur le tournant**. Sortie rapide : un froissement de tissu ou rien.
- **Les clics sont sous les grands moments** : chaque clic, tic et touche culmine au moins 6 dB sous le moment le plus fort du film. L'événement le plus fort n'est jamais un clic.
- Un clic double ne joue pas sous un appui simple : un appui, un clic.
- Les sons de la liste `rejetes` du catalogue ne se récupèrent jamais par leur adresse.

## Placement
| Événement | Son | Où exactement |
|---|---|---|
| appui, clic, envoi | un clic sec (`mixkit-3124`, ou Kenney `click_001`) | sur l'appui visible (l'image du creux) |
| changement d'état (coche, bascule, pas de compteur) | un tout petit tic, sur un pas sur deux ou trois | l'image où l'état bascule |
| frappe | touches douces (`mixkit-2533`) une sur deux ou trois, vitesse 0,9-1,1, −14 à −18 dB | sur les caractères ; muet quand la frappe s'arrête |
| une carte ou feuille se pose | tranche de papier ou tapotement mat (`mixkit-2384`) | l'image d'atterrissage |
| le grand coup | le souffle du lit et son retour ; dessous un tapotement mat ou rien | la première image après le silence |
| le tournant | la montée ou le changement de registre de la musique ; aucun effet | sur le temps fort dans la coupe |
| sortie rapide ou balayage (hors tournant) | froissement de tissu ou rien ; jamais un balayage d'air | son pic sur l'image de coupe |
| une coupe portée dans un film sans voix | le kick du lit | 2-3 images après la coupe |
| la fin | rien | |
**Aucun son** pour : mouvements courants, glissés de curseur, la plupart des coupes, chaque membre d'une série après les premiers, boucles de traitement, survols, dérives, changements de couleur, un chiffre qui défile.
**Jamais** : le même whoosh sur deux coupes de suite ; deux effets empilés sur une image (whoosh + coup + clic) ; un son comme **seule** preuve d'un événement (il doit se voir aussi).

## Silences dessinés
1. **L'ouverture** calme : pas d'effet avant le premier mot ; la musique entre sur lui.
2. **Souffle avant le coup** : 6 à 18 images de silence (ou presque) juste avant le grand coup et avant la révélation.
3. **Le creux** (breakdown) : le lit s'éclaircit au milieu pour que la reprise compte.
4. **Changement de registre au tournant de l'histoire** : la musique change de couleur, pas un effet.
5. **La fin** : musique seule, dernière demi-seconde muette ou qui s'éteint.

## Niveaux
| Élément | Niveau |
|---|---|
| loudness intégré, web | −14 à −19 LUFS ; mix calme haut de gamme −19 à −22 ; ≥ −14 pour réseaux sociaux (export : −14, crête ≤ −1 dBTP mesurée **après** encodage AAC) |
| crête vraie | ≤ −1 dBTP |
| lit sous une voix | 8 à 12 dB sous la voix |
| effets d'UI (clics, tics, papier, tapotements) | +3 à +9 dB sur le lit à l'attaque, et ≥ 6 dB sous le moment le plus fort du film |
| frappe | +0 à +4 dB sur le lit, plus bas que les clics |
| le coup principal | +12 dB sur le lit au plus (il tombe du souffle, il en faut moins) |
| tout | jamais +14 dB ; rien qui sonne au-delà de 400 ms |
Ordre de mixage : la voix d'abord, puis le lit, puis seulement les effets voulus. Deux sons qui se battent : en retirer un. Les fichiers du catalogue diffèrent de jusqu'à 20 dB (`l50_db`) : régler chaque cue en chiffres, puis mesurer l'audio seul.

## Grille de synchro
Images par temps = `fps × 60 / BPM` (`sons.py grille <bpm> --fps 30`). 120 bpm à 30 i/s : 15 images par temps, 60 par mesure ; 100 bpm : 18 / 72 ; 128 bpm : 14,06 / 56,25.
- **Film musique seule** : couper sur le temps ou le demi-temps ; kick 2-3 images après une coupe portée ; poser le coup principal sur le **premier temps d'une mesure** (le champ `first_beat_s` du catalogue donne le premier temps mesuré de chaque piste ; `good_from_s` l'endroit où elle démarre bien).
- **Film avec voix** : l'image suit la voix, les effets suivent l'image.
- Arrondir **par temps** à partir d'une grille flottante ; ne jamais cumuler des temps arrondis. Pour le rythme d'une musique existante : `${CLAUDE_PLUGIN_ROOT}/scripts/run beats.py`.

## Choisir, récupérer, créditer
1. **Palette par film** : 4 à 8 fichiers, courts et secs : un clic pour les appuis, un tic pour les états, des touches douces pour la frappe, du papier ou du tissu pour les atterrissages, un tapotement mat pour le grand coup (ou aucun), un froissement pour une sortie rapide (ou aucun). `sons.py liste --role clic` (ou `tic`, `touche`, `papier`, `impact`, `whoosh`).
2. **Musique** : sans histoire de droits, `sons.py musique --pour "dev tool" --energie 2-4 --bpm 90-130`. Choisir **pour le monde de ce film**, jamais le lit d'un exemple. Les ambiances sont déduites des étiquettes : **écouter avant de verrouiller**. Un film musique-seule veut une piste avec des temps nets (`first_beat_s`), un film à voix une piste qui s'efface.
3. **Récupérer** : `sons.py prendre <id>…` télécharge dans `2-generes/sons/`, écrit `credits.md` (une ligne par fichier, la licence nommée) et une ligne dans `2-generes/log.jsonl`. Les packs Kenney (CC0, aucun crédit requis, un remerciement apprécié) sont à télécharger à la main depuis leur page.
4. **Licences** : Mixkit (usage dans une œuvre, **jamais redistribué seul ni dans un outil ou modèle**), Kenney CC0, musiques Mixkit sans crédit, musiques CC BY 4.0 **avec la ligne de crédit obligatoire** dans la description ou le générique (`credits.md`). Relire la licence de la piste précise avant livraison à un client ; ne jamais enregistrer un son libre auprès d'un service de gestion de droits. Le catalogue date de novembre 2026 : une adresse peut avoir changé.

## Liste avant rendu
- Chaque cue tombe sur un événement nommé de l'horloge (`timing.json`).
- Aucun cue ne vient du rejet (carillon, verre, riser, whoosh d'air) ni de la fin.
- ~un effet audible par seconde au plus ; séries sonorisées une fois sur deux ou trois.
- Le grand coup tombe d'un souffle ; son tapotement ≤ +12 dB sur le lit.
- Ni pas, ni souffle d'air nulle part ; aucun whoosh sur le tournant ; le lit d'un film calme n'a pas de coup sur chaque temps.
- Chaque clic, tic, touche culmine ≥ 6 dB sous le moment le plus fort.
- `sons.py mesure film.mp4` (`--muet` pour un film sans son voulu) : loudness, crête, ouverture calme, fin plus basse que la moyenne : tout PASS. L'audio rendu **seul** mesuré, puis réécouté en stéréo, bas et en mono.
