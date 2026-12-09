# Démo 2 — Film institutionnel : plans vidéo IA + motion design (60 s, 16:9)

**Ce que ça montre :** un film d'entreprise sobre et premium. Plans B-roll générés par IA (OpenRouter), titrages et infographies en motion design, voix off posée, musique d'ambiance, sous-titres, étalonnage commun, QA et export.
**Coût typique :** 2 à 8 € (6 plans vidéo IA de 5 s ; le prix exact de chaque modèle est affiché avant achat). 0 € de plans si tu fournis tes propres images.
**Durée :** 45 à 90 min (la génération vidéo est lente).

> Remplace ce qui est entre crochets, ou garde l'exemple fictif « Helio Énergie ».

## Le prompt (à copier tel quel)

```text
Si video-toolbox n'est pas encore installé, installe-le d'abord en suivant https://raw.githubusercontent.com/ohvignas/claude-video-toolbox/main/INSTALL.md (Claude Code, Codex, Gemini CLI ou autre agent), puis :

Fais un film institutionnel pour mon entreprise avec le plugin video-toolbox : plans vidéo générés par IA + motion design, du début à la fin, en montrant chaque étape.

L'ENTREPRISE
- Nom : [Helio Énergie]
- Activité : [installe et entretient des panneaux solaires pour les PME depuis 2011]
- Chiffres clés : [1 200 sites équipés · 38 MW installés · 92 % de clients qui renouvellent]
- Valeurs : [fiabilité, proximité, transparence]
- Public : [dirigeants de PME, partenaires, futurs salariés]
- Logo : [chemin/vers/logo.svg, ou « crée un logotype texte sobre »]
- Charte : [#0E2A47 bleu marine, #F2B134 or, #F7F5F0 blanc cassé, #1C1C1C texte] — police [Source Serif pour les titres, Inter pour le texte]
- Mes propres images ou vidéos (facultatif) : [dossier/ ou « aucune »]

LA VIDÉO
- 60 s, 16:9, 1920x1080, 25 i/s. Ton institutionnel, calme, crédible.
- 6 parties : ouverture logo (0-5 s) → qui nous sommes (5-15 s) → le terrain : 3 plans B-roll (techniciens sur un toit, panneaux au lever du soleil, échange avec un client) (15-35 s) → les 3 chiffres clés en infographie animée (35-47 s) → les valeurs (47-55 s) → signature logo + site (55-60 s).
- Plans IA : 6 plans de 5 s, photoréalistes, lumière naturelle chaude, caméra lente (travelling ou drone), sans texte ni logo dans l'image, pas de visage reconnaissable en gros plan. Le suffixe et les interdits du style s'ajoutent à chaque prompt.
- Motion : bandeaux de titre et chiffres qui s'écrivent, entrées 0,6 s amortissement 1.0 (sobre, sans rebond), fondus enchaînés de 0,5 s entre les plans.
- Voix off française posée (environ 140 mots), sous-titres incrustés, musique piano + cordes légère à -22 dB sous la voix, son final à -16 LUFS.
- Même étalonnage sur tous les plans (contraste doux, tons chauds).

AVANT TOUTE GÉNÉRATION, DEMANDE-MOI (une seule question groupée) :
1. Quels abonnements j'ai déjà : ElevenLabs, HeyGen, Higgsfield, OpenRouter (crédits), autre ?
2. Plans vidéo : OpenRouter (tu me montres 3 modèles avec prix par plan, classement et un aperçu du coût total) / Higgsfield si j'ai l'abonnement / l'outil intégré de ton agent s'il en a un / mes propres images ?
3. Voix et musique : mon abonnement ElevenLabs / OpenRouter / gratuit (voix du système, pas de musique) ?
Montre le coût total estimé et attends mon OK avant de lancer les 6 plans. Génère d'abord 1 plan test, montre-le, puis les 5 autres.

DÉROULÉ ATTENDU (annonce chaque étape par une ligne « ÉTAPE n/11 — … ») :
1. Mémoire : lis ma mémoire ; si elle est vide, /video-setup.
2. Style guide « [helio] » : charte, logo rangé dans le style, suffixe de prompt IA et interdits, image de style à valider.
3. Projet 16:9 lié au style. Mes fichiers éventuels vont dans 1-sources/.
4. Script voix off (je valide le texte) + brief chiffré + horloge timing.json.
5. Voix off, puis horloge recalée sur les mots réels.
6. Plans IA : 1 test → mon OK → les autres ; chaque prompt, modèle et coût dans 2-generes/log.jsonl.
7. Étalonnage commun des plans + upscale ou détourage si besoin.
8. Montage HyperFrames : plans, titrages, infographies, sous-titres, musique (tout lu dans style/).
9. Captures de 6 images clés → un tour de correction → hyperframes check.
10. Rendu brouillon → QA du relecteur indépendant (images figées, coupures, texte lisible, loudness, conformité au style) : tableau chiffré PASS/FAIL, corrections.
11. Rendu final, export YouTube + master, puis 4-controle/DEMO.md (étapes, temps, coûts réels, chiffres QA, planche de 6 images, GIF de 6 s en 720p).

Ne publie rien. À la fin, donne-moi les chemins de l'export, du GIF et de DEMO.md, et le coût total réel.
```

## Ce qu'on voit à l'écran (pour filmer la démo)
| Étape | À montrer |
|---|---|
| 2 | le suffixe de prompt IA du style : tous les plans auront le même look |
| 6 | le choix du modèle avec prix, le plan test, puis le lot |
| 7 | avant/après étalonnage côte à côte |
| 10 | le tableau QA du relecteur |
| 11 | le coût total réel dans `PROJET.md` |

## Rendu
<!-- Après le test : déposer examples/rendus/02-institutionnel.gif et le lien vers la vidéo -->
_À venir._
