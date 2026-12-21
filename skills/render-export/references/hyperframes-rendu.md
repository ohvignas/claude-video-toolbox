# HyperFrames : rendu, vitesse, formats, diagnostic (référence)

Sources : hyperframes.heygen.com (guides/rendering, packages/cli, packages/engine, packages/producer, guides/performance, concepts/determinism, guides/4k-rendering, guides/hdr, guides/motion-blur, deploy/overview, deploy/aws-lambda, guides/video-editor-cheatsheet), lues le 2026-12-21.
Version vérifiée : CLI 0.10.44 (références `hyperframes-cli/references/preview-render.md` du plugin officiel). Certains flags de la doc en ligne (`--start/--end`, `--page-motion-blur`, `--prores-profile`, `--video-frame-format`) arrivent avec les versions suivantes : `/video-update`.
Toujours passer par `${CLAUDE_PLUGIN_ROOT}/scripts/hf` (jamais `npx hyperframes`). Le plus simple : `scripts/run rendu.py <profil>` (choisit les flags, vérifie le fichier, range la sortie). Un flag absent de la CLI installée est retiré par `rendu.py` avec un avertissement : `scripts/hf render --help` fait foi.

## 1. Quel rendu pour quel moment

| Moment | Commande | Pourquoi |
|---|---|---|
| Vérifier un plan (3 s) | `rendu.py plan --start 12 --end 15` | `--start/--end` : seulement la plage, en `draft` |
| Brouillon complet | `rendu.py brouillon` | `--quality draft`, ne change ni timing ni composition |
| Image fixe à un instant | `hf snapshot` ou `hf check --at 4.2 --snapshots` | pas d'encodage |
| Final livraison | `rendu.py final` | `--quality high` (= `delivery`), PNG pour l'UI si texte fin |
| Master montage | `rendu.py master` | MOV ProRes (`--prores-profile hq` sans alpha, `4444` avec) |
| Incrustation transparente | `rendu.py overlay` | WebM VP9 alpha (`--format webm`) ou MOV 4444 |
| Netteté maximale texte/SVG | `rendu.py 4k` | `--resolution 4k` : supersampling, même mise en page, ~4× plus lent |
| Séquence d'images | `--format png-sequence` | RGBA, dossier |
| Diffusion streaming | `--format hls` | `master.m3u8`, segments `--hls-segment-seconds 4` |
| GIF | `--format gif --gif-loop 0` | ≤ 30 fps, pas d'audio |
| N variantes (prénoms, prix, langues) | `rendu.py batch lignes.json` | `--batch` : un fichier par ligne de variables |

Qualités : `draft` < `standard` < `looks` (défaut, CRF 16) < `high` = `delivery`. `--crf 0-51` ou `--video-bitrate 10M` (exclusifs, refusés en MOV).

## 2. Vitesse (du plus rentable au moins)

1. **Ne pas tout rendre** : `--start/--end` pour un plan, `snapshot`/`check --at` pour une image.
2. **`--quality draft`** pour toute itération ; `high` seulement à la fin.
3. **Coût navigateur** (cause n°1 des rendus lents, `guides/performance`) :
   - limiter `backdrop-filter` et `filter: blur()` (un seul calque, ou image pré-rendue) ;
   - ne pas animer des dizaines d'éléments avec `box-shadow` ;
   - images dimensionnées au rendu réel (3840×2160 suffit pour un plein cadre 1080p à 2×) ; une image 8000 px = pause à son apparition ;
   - pas de lecture puis écriture du layout dans la même image (layout thrashing) ; peu de nœuds DOM ;
   - animer seulement `transform`/`opacity`.
   Mesure de la doc : 25,0 s → 9,8 s sur 300 images 1080p en retirant une seule propriété CSS coûteuse.
4. **Workers** : `--workers auto` (défaut, 1 à 24, ~256 Mo de RAM chacun). Machine ≤ 8 Go : `--low-memory-mode` auto (1 worker). Plusieurs rendus en même temps se bloquent l'un l'autre (`--wait`, verrou par compte) : un rendu à la fois.
5. **`--experimental-fast-capture`** (actif si possible, `drawElement`, ~2×) et **`--page-side-compositing`** (actif, transitions shader ~6×) : ne pas les couper.
6. **`--gpu`** : encodage matériel (VideoToolbox sur Mac, NVENC…). Utile sur les longs films ; refusé avec `--chroma-subsampling 444`, HDR10 de livraison et HLS. Le décodage des vidéos sources passe déjà par VideoToolbox sur Mac.
7. **Flou de mouvement** : `data-motion-blur="on"` coûte 1,5 à 3× ; `--page-motion-blur off` rend net sans toucher la composition (brouillons).
8. **WebM** est bien plus lent que MP4 (VP9) : rendre en MP4 pour vérifier, WebM seulement pour livrer un overlay. `--vp9-cpu-used 4` accélère, `2` compresse mieux.
9. **Cache d'extraction vidéo** : `--frames-cache-dir` (défaut `$TMPDIR/hyperframes-extract-cache-<uid>`), clé = chemin + mtime + taille. Le garder entre deux rendus du même projet ; le vider (`hf clean`) quand le disque est plein. 2 Go libres minimum (`hf doctor`).
10. **Longs rendus** (> 4 min, ou crash) : `HF_SEGMENTED_CAPTURE=true` + `--resume` reprend les segments finis. FFmpeg ≥ 5.
11. **Mesurer** : `hf benchmark --runs 3 --json` avant/après une optimisation.
12. **Hors machine** : `hf cloud render` (HeyGen, payant), `hf lambda render` (AWS, chunks en parallèle, SDR), Cloud Run. Toujours demander à l'utilisateur (coût).

## 3. Formats et livrables

- MP4 : H.264, AAC. `--keyframe-interval 2` (seek et plateformes), `--max-bitrate 8M` (+ `--buffer-size` = 2× par défaut) pour plafonner.
- Texte fin, captures d'écran, UI : `--video-frame-format png` ; master très net : `--chroma-subsampling 444` (2 à 3,5× plus lent, illisible dans Firefox et Windows Media Player : master seulement, jamais pour les réseaux).
- MOV : ProRes `4444` (alpha, défaut), `hq`, `422`, `lt`, `proxy` (sans alpha : transparent → noir). Pas de `--crf`.
- Transparence : `html`, `body` et fond plein cadre **sans** couleur. Vérifier un WebM : `ffprobe` doit montrer `ALPHA_MODE=1` (un `yuv420p` ne prouve rien), ou extraire une image : `ffmpeg -c:v libvpx-vp9 -i o.webm -frames:v 1 -pix_fmt rgba o.png`.
- 4K : `--resolution 4k|landscape-4k|portrait-4k|square-4k|1440p` ; même ratio obligatoire, échelle entière ; pas d'alpha (pas avec webm/mov : alpha à la taille native) ; ne gagne rien sur vidéos/images 1080p ni sur `<canvas>`.
- HDR : automatique seulement si une source est HDR (PQ/HLG) ; sinon SDR. `--sdr` pour garder `filter`, `backdrop-filter`, `mix-blend-mode` sur une vidéo HDR.
- Cadence : `--fps` (défaut `data-fps`, sinon 30 ; 1–240 ; `30000/1001` accepté).
- Provenance : le fichier porte `hyperframes_renderer` et `hyperframes_version`. Les retirer (client qui ne veut pas d'outil visible) : `ffmpeg -i in.mp4 -map_metadata -1 -c copy out.mp4` (fait par `export.sh … --sans-meta`).

## 4. Variables de composition (une composition, N vidéos)

- Déclarer sur la racine `<html>` un **tableau** : `data-composition-variables='[{"id":"prenom","type":"string","label":"Prénom","default":"Léa"},{"id":"prix","type":"string","label":"Prix","default":"49 €"}]'`.
- Lire dans le script : `const v = window.__hyperframes.getVariables(); el.textContent = v.prenom;`. Une sous-composition peut recevoir ses valeurs par `data-variable-values`.
- Un rendu : `hf render --variables '{"prenom":"Tom"}'` (objet par id ; les clés absentes gardent leur défaut) ou `--variables-file v.json` ; `--strict-variables` échoue sur une clé inconnue ou un mauvais type.
- Lot : `hf render --batch lignes.json --output "renders/{name}.mp4" --strict-variables` (tableau JSON ou `{ "rows": [...] }` ; pas avec `--variables`). `--batch-concurrency 1` par défaut (chaque rendu a déjà ses workers), `--batch-fail-fast`. Un `manifest.json` (variables, statut, sortie, erreur, durée par ligne) est écrit à côté : fini = aucune ligne en échec et chaque fichier non vide. `rendu.py batch lignes.json` fait tout ça.
- La durée racine `data-duration` ne peut pas venir d'une variable.
- Multi-format : une racine par format (`index.html` 16:9, `compositions/9x16.html`…) qui monte les mêmes scènes et lit les mêmes variables, rendue avec `--composition`, puis `hf check --composition … --safe-zone reels`. `--resolution` ne change jamais le ratio.

## 5. Déterminisme (pourquoi un rendu ≠ l'aperçu)

- Le rendu cherche chaque image : `t = frame / fps`, timelines GSAP en pause, jamais jouées. L'aperçu peut saccader, le rendu ne saute jamais une image.
- Horloge virtuelle : `Date`, `performance.now()`, `requestAnimationFrame`, `setTimeout` lisent le temps du film ; `Math.random()` est réamorcé à chaque seek. Mais le lint refuse : `non_deterministic_code`, `timer_in_composition`, `requestanimationframe_in_composition`, `gsap_infinite_repeat` (mettre un `repeat` fini).
- Timeline GSAP `paused: true`, enregistrée dans `window.__timelines["<data-composition-id>"]`. Une composition **sans** timeline (carton fixe, audio seul) doit porter `data-no-timeline` sur la racine, sinon chaque rendu attend ~45 s le player (`lint` : `missing_data_no_timeline`).
- `<video>` : ne jamais animer ses `width/height/top/left` ni appeler `play()`, `pause()`, `currentTime` ; animer un `div` qui l'enveloppe. Médias en fichiers locaux.
- Polices : un seul `@font-face` par police, déclaré à la racine ; police introuvable = texte absent (`hf doctor`).
- Pas de `fetch` pendant le rendu ; médias distants téléchargés avant (limite 8 Gio, 30 min).
- Polices et Chrome varient d'une machine à l'autre : `--docker` fige Chromium, polices et FFmpeg (CI, rendu reproductible, livraison client sur plusieurs machines). Démarrage plus lent.
- Flou de mouvement : légèrement différent selon le nombre de workers (~60 dB PSNR), invisible.

## 6. Diagnostic d'un rendu raté

Ordre : `hf doctor --json` (regarder `renderReady`, pas `ok` ; polices : sans police aucun texte n'est rendu) → `hf lint` → `hf check --json` → relancer avec `--debug` (garde `render.log` et les intermédiaires) et `HF_DEBUG_RENDER=1`. Garder la **première** erreur exacte.

| Erreur | Cause | Action |
|---|---|---|
| `COMPOSITION_SCRIPT_FAILED` | le script plante au démarrage | corriger le JS ; relancer ne sert à rien |
| « kept the page busy » / `page script busy in:` | boucle infinie, callback qui ne rend pas la main | lire la ligne citée ; `--workers 1` sur machine lente |
| `COMPOSITION_SETUP_REJECTED` | `window.__hf.buildReady` rejetée | préchargement d'asset raté |
| `COMPILE_TIMEOUT` | compilation > 10 min | alléger ; `HYPERFRAMES_COMPILE_TIMEOUT_MS` |
| `COMPOSITION_TOO_LARGE` | HTML > 16 Mo (données inline, base64) | sortir les médias en fichiers |
| `RENDER_BLOCKED` | piste audio illisible, disque plein | réencoder l'audio, libérer de la place |
| timeout navigation / player | page lente à charger | `--browser-timeout 120` (s), `--player-ready-timeout 90000` (ms) |
| média absent mais rendu « réussi » | `--best-effort` (défaut) tolère | livraison : `--no-best-effort --strict` |
| « No space left », « Operation not permitted » | sandbox Bash | relancer hors sandbox (CLAUDE.md) |

Lire la 2e ligne du résumé de `render` : `beginframe|screenshot capture · software gpu · compile 0.7s · setup 1.1s · capture 8.1s · encode 5.8s`. `capture` long = composition lourde (§2.3) ; `encode` long = format (WebM, 4:4:4) ou `--gpu` à essayer ; `setup` ~45 s = `data-no-timeline` manquant. Sur Mac la capture passe toujours par screenshot (BeginFrame seulement sous Linux/Docker).

Après chaque rendu : fichier non vide, `ffprobe` durée et taille attendues, nombre d'images = durée × fps (une bonne durée ne prouve pas que toutes les images sont là), regarder des images décodées. `rendu.py` le fait.

## 7. Éditeur navigateur (`hf preview`, port 3002)

Panneaux : fichiers, aperçu, Design, timeline. **« Auto-record manual edits as keyframes » est actif par défaut** : une retouche à la tête de lecture devient une animation ; le couper dans la barre de la timeline pour une retouche fixe.
Raccourcis (monteur) : Espace lecture · J/K/L · ←/→ image (Shift : 10) · I/O zone de travail (A/E y aller) · Shift+L boucle · M muet · F plein écran · V sélection · B lame · S couper à la tête de lecture · N magnétisme · K image clé · R enregistrer un geste · G grille · Cmd+G grouper · `?` tous les raccourcis.
Équivalences : Premiere « Razor » (C) = B ; « Add edit » (Cmd+K) = S ; In/Out = I/O ; Snap = N.

## 8. Autres commandes utiles de la CLI

- `hf snapshot --range 3,5 --frames 8` (planche d'un plan), `--review` (feuille de beats, coutures, cadres téléphone), `--zoom "#cta" --zoom-scale 3`, `--against ref.mp4`.
- `hf compare v1/ v2/ --at 4.5 --labels v1,v2 --out compare.png` : deux versions côte à côte (revue client avant/après) ; `hf grade-compare --luts a.cube,b.cube` pour l'étalonnage.
- `hf check --safe-zone tiktok|reels|shorts|standard` : texte hors des zones d'interface des réseaux ; `--at <s>`, `--range a-b`, `--samples 9`.
- `hf transcribe --to srt` (Whisper/Parakeet local), `hf tts` (Kokoro local, gratuit, pour une voix témoin avant ElevenLabs).
- `hf remove-background` (`--output .webm|.mov`, `--quality balanced`), `hf normalize-audio --lufs -14 --write`.
- `hf catalog --query "lower third" --json` puis `hf add <bloc>` : blocs du registre avant d'écrire à la main.
- `hf info --media --json` : médias et durée ; `hf compositions --json`.
- `hf clean --dry-run` puis `hf clean` : restes de rendus interrompus et proxys.
- Mode agent automatique hors TTY (`HYPERFRAMES_AGENT=1`) : une commande qui voudrait confirmer sort en code 2 et demande `--yes`.
