# Démo 3 — Short vertical avec ton clone HeyGen sur une actu IA (35 s, 9:16)

**Ce que ça montre :** l'agent trouve une vraie nouveauté IA du moment (avec ses sources), écrit le script, ton avatar HeyGen le dit, puis le motion design, les sous-titres dynamiques et le son sont ajoutés, avant la QA et l'export Reels / TikTok / Shorts.
**Il faut :** un compte HeyGen avec ton avatar (ton « clone »). Sans compte HeyGen, l'agent propose une autre solution (voir le prompt).
**Coût typique :** les crédits HeyGen d'une vidéo de 35 s sur ton abonnement, plus 0 à 1 € de plans IA facultatifs.
**Durée :** 20 à 40 min.

## Le prompt (à copier tel quel)

```text
Si video-toolbox n'est pas encore installé, installe-le d'abord en suivant https://raw.githubusercontent.com/ohvignas/claude-video-toolbox/main/INSTALL.md (Claude Code, Codex, Gemini CLI ou autre agent), puis :

Fais un short vertical où mon avatar HeyGen présente une nouveauté IA de cette semaine, avec le plugin video-toolbox, du début à la fin, en montrant chaque étape.

LE SUJET
- Cherche sur le web les 3 annonces IA les plus marquantes des 7 derniers jours (sources officielles : blog de l'éditeur, communiqué, documentation). Propose-les-moi avec date et lien ; je choisis.
- N'invente rien : chaque chiffre ou fait dit dans la vidéo doit venir d'une source que tu me montres.

LA VIDÉO
- 35 s maximum, 9:16, 1080x1920, 30 i/s.
- Accroche en 2 s (une phrase qui arrête le scroll) → ce qui sort → pourquoi c'est important, 2 points concrets → comment l'essayer → appel à l'abonnement.
- Script parlé d'environ 90 mots, tutoiement, ton direct, phrases courtes.
- Mon avatar en plan poitrine, au centre. Par-dessus, en motion design : le nom de la nouveauté en titre, 2 encarts chiffrés, captures ou logo du produit sous forme de cartes qui glissent, une barre de progression en bas.
- Sous-titres dynamiques mot par mot, 2 à 4 mots à l'écran, mot clé en couleur d'accent, placés dans la zone sûre (ni dans les 12 % du haut ni dans les 22 % du bas).
- Petit bruitage « whoosh » à chaque changement d'encart, musique discrète à -24 dB, son final à -14 LUFS.

AVANT TOUTE GÉNÉRATION, DEMANDE-MOI (une seule question groupée) :
1. Quels abonnements j'ai déjà : HeyGen (avec mon avatar ?), ElevenLabs (ma voix clonée ?), Higgsfield, OpenRouter (crédits), autre ?
2. L'avatar : mon avatar HeyGen (liste mes avatars et voix, je choisis) / un avatar générique HeyGen / pas d'avatar (voix off + motion design plein écran) ?
3. Voix : celle de mon avatar HeyGen / ma voix clonée ElevenLabs envoyée à HeyGen / OpenRouter ?
4. Bruitages et musique : ElevenLabs / OpenRouter / gratuit (sans musique) / l'outil intégré de ton agent s'il en a un ?
Montre les crédits ou le coût de chaque génération et attends mon OK. N'utilise mon clone que pour moi, jamais pour faire parler quelqu'un d'autre.

DÉROULÉ ATTENDU (annonce chaque étape par une ligne « ÉTAPE n/10 — … ») :
1. Mémoire : lis ma mémoire ; si elle est vide, /video-setup.
2. Style guide : utilise mon style de chaîne s'il existe, sinon crée « [ma-chaine] » avec moi (couleurs, police, style des sous-titres, zones sûres 9:16).
3. Veille : 3 nouveautés avec sources → mon choix.
4. Projet 9:16 lié au style. Script (je valide) + horloge timing.json.
5. Avatar HeyGen : génère la vidéo parlée sur fond uni (vert ou couleur du style) → 2-generes/, coût dans log.jsonl.
6. Détourage de l'avatar si besoin, transcription mot par mot, horloge recalée sur les vrais mots.
7. Motion design HyperFrames : encarts, cartes, barre de progression, sous-titres dynamiques (tout lu dans style/).
8. Captures de 5 images clés → un tour de correction → hyperframes check.
9. Rendu brouillon → QA du relecteur indépendant (synchronisation lèvres et sous-titres, zones sûres, texte lisible sur téléphone, loudness, conformité au style) : tableau chiffré PASS/FAIL, corrections.
10. Rendu final, export reels (vertical), titre + description + 5 hashtags dans 6-publication/, puis 4-controle/DEMO.md (étapes, temps, coûts réels, chiffres QA, sources, planche de 6 images, GIF de 6 s en 540x960).

Ne publie rien sans me demander. À la fin, donne-moi les chemins de l'export, du GIF et de DEMO.md.
```

## Ce qu'on voit à l'écran (pour filmer la démo)
| Étape | À montrer |
|---|---|
| 3 | les 3 actus avec leurs sources, puis ton choix |
| 5 | la liste de tes avatars HeyGen, puis la vidéo parlée brute |
| 7 | l'avatar seul, puis avec le motion design par-dessus |
| 9 | le contrôle des zones sûres et de la synchronisation des sous-titres |
| 10 | le short final et le texte de publication prêt |

## Rendu
<!-- Après le test : déposer examples/rendus/03-short-avatar.gif et le lien vers la vidéo -->
_À venir._
