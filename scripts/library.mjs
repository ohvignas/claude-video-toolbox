// Assemble la bibliothèque de presets : library/core.js + <presets>/*.js → <out>/dist/motion-lib.js,
// et génère <out>/CATALOG.md (lu par le skill et par l'IA). Vérifie d'abord les règles de chaque preset.
// Usage : node scripts/library.mjs [--presets <dir>] [--out <dir>]
//   défauts : --presets library/presets, --out library
// Code de sortie 1 et une ligne « ERREUR <id> : <règle> » par violation ; rien n'est écrit dans ce cas.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const LIB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../library');
const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : d; };
const PRESETS = opt('--presets', path.join(LIB, 'presets'));
const OUT = opt('--out', LIB);

const CATS = ['Fonds', 'Fonds animés', 'Texte & titres', 'Bandeaux', 'Transitions', 'Lumière & overlays', 'Interface', 'Données', 'Appels à l\'action', 'Logo & marque', 'Caméra', 'Objets 3D'];

// Règles vérifiées sur le code source de chaque preset. Le message commence par le nom de la règle.
const COLOR = [
  /#(?!(?:fff|ffffff|000|000000)\b)[0-9a-f]{3,8}\b/gi,
  /rgba?\(\s*(?!255\s*,\s*255\s*,\s*255\b|0\s*,\s*0\s*,\s*0\b)\d[^)]*\)/gi,
  /hsla?\([^)]*\)/gi,
  /\b0x(?!(?:ffffff|000000)\b)[0-9a-f]{6}\b/gi,   // couleurs Three.js (0xRRGGBB)
];
const TIMELINE = [
  /repeat\s*:\s*-1/g,
  /\b(?:Date\.now|performance\.now|requestAnimationFrame|setTimeout|setInterval|Math\.random)\b/g,
  /\bscrambleText\b|\bRoughEase\b|CustomWiggle[\s\S]*?type\s*:\s*['"]random/g,   // plugins à tirage aléatoire interne
];
const EASE = /(['"`])((?:(?:power[0-4]|expo|back|elastic|circ|sine|quad|cubic|quart|quint|bounce|steps)(?:\.(?:in|out|inOut))?(?:\([^)]*\))?|cubic-bezier\([^)]*\)))\1/g;
// Clés réservées par HyperFrames et le moteur (lues sur le .clip ou l'élément du preset) : jamais un réglage
const RESERVED = ['start', 'duration', 'preset', 'width', 'height', 'composition-id', 'track-index', 'track-kind'];
const uniq = a => [...new Set(a)];

// Retire les commentaires // et /* */ (remplacés par des espaces, retours à la ligne gardés) avant les scans
// couleur / timeline / ease : un exemple cité en commentaire n'est pas du code. Chaînes, gabarits `…${…}…`
// et expressions régulières sont parcourus pour ne pas prendre « https:// » ou /\/\// pour un commentaire.
function stripComments(src) {
  let out = '', i = 0, prev = '';
  const n = src.length, blank = s => s.replace(/[^\n]/g, ' ');
  const stack = [];   // profondeur d'accolades de chaque ${ … } ouvert dans un gabarit
  const regexOk = () => !prev || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /\b(?:return|typeof|case|in|of|void|delete|new)$/.test(out.trimEnd());
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { const j = src.indexOf('\n', i); const e = j < 0 ? n : j; out += blank(src.slice(i, e)); i = e; continue; }
    if (c === '/' && d === '*') { const j = src.indexOf('*/', i + 2); const e = j < 0 ? n : j + 2; out += blank(src.slice(i, e)); i = e; continue; }
    if (c === '\'' || c === '"') {
      let j = i + 1; while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1); i = j + 1; prev = c; continue;
    }
    if (c === '`' || (c === '}' && stack.length && stack[stack.length - 1] === 0)) {
      if (c === '}') stack.pop();
      let j = i + 1;
      while (j < n && src[j] !== '`' && !(src[j] === '$' && src[j + 1] === '{')) j += src[j] === '\\' ? 2 : 1;
      if (src[j] === '$') { stack.push(0); out += src.slice(i, j + 2); i = j + 2; prev = '{'; }
      else { out += src.slice(i, j + 1); i = j + 1; prev = '`'; }
      continue;
    }
    if (c === '/' && regexOk()) {
      let j = i + 1, cls = false;
      while (j < n && src[j] !== '\n' && (cls || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
      out += src.slice(i, j + 1); i = j + 1; prev = 'x'; continue;
    }
    if (stack.length) { if (c === '{') stack[stack.length - 1]++; else if (c === '}') stack[stack.length - 1]--; }
    out += c; i++;
    if (!/\s/.test(c)) prev = c;
  }
  return out;
}
const found = (code, res) => uniq(res.flatMap(re => [...code.matchAll(re)].map(m => m[0])));

// Faux kit : la factory est appelée sans navigateur, seules ses métadonnées comptent
const fakeKit = {
  T: () => '', M: { easeIn: 'expo.out', easeOut: 'power2.in', dur: .6, stagger: .07, amort: .8 },
  threeKit: () => ({}), kit3d: () => ({}), ICON_BOLT: '', CURSOR: '',
  esc: s => s, span: () => 8, vie: () => {}, fondClair: () => false, fr: { defs() {}, rich: s => s }, icon: () => '',
};

const errors = [];
const err = (id, msg) => errors.push(`ERREUR ${id} : ${msg}`);
const metas = [];
const files = fs.existsSync(PRESETS) ? fs.readdirSync(PRESETS).filter(f => f.endsWith('.js')).sort() : [];
if (!files.length) err('-', `aucun preset dans ${PRESETS}`);

for (const f of files) {
  const fid = f.slice(0, -3);
  const code = fs.readFileSync(path.join(PRESETS, f), 'utf8');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fid)) err(fid, 'id : nom de fichier en kebab-case ASCII attendu');
  const got = [];
  const ctx = vm.createContext({ MotionLib: { register: (id, fac) => got.push({ id, ...fac(fakeKit) }) } });
  try { vm.runInContext(code, ctx, { filename: f, timeout: 1000 }); }
  catch (e) { err(fid, `chargement : ${e.message}`); continue; }
  if (got.length !== 1) { err(fid, `register : un seul MotionLib.register attendu (${got.length} trouvé)`); continue; }
  const m = got[0];
  if (m.id !== fid) err(fid, `id : '${m.id}' doit être le nom du fichier`);
  if (!CATS.includes(m.cat)) err(fid, `catégorie : '${m.cat}' inconnue (attendu : ${CATS.join(', ')})`);
  for (const k of ['name', 'desc', 'use']) if (typeof m[k] !== 'string' || !m[k].trim()) err(fid, `champ : '${k}' manquant`);
  if (!m.html) err(fid, 'champ : \'html\' manquant');
  if (typeof m.build !== 'function') err(fid, 'champ : build(root, tl, T, p, M) manquant');
  if (!(typeof m.duree === 'number' && m.duree > 0)) err(fid, 'champ : \'duree\' (nombre de secondes > 0) manquant');
  if (m.params && typeof m.params === 'object') {
    for (const k of Object.keys(m.params)) if (RESERVED.includes(k)) err(fid, `réglage réservé ${k}`);
    else if (!/^[a-z][a-z0-9]*$/.test(k)) err(fid, `réglage : clé '${k}' en minuscules sans tiret attendue (lue depuis data-${k})`);
  }
  const sig = m.signature;
  if (sig !== undefined && !(sig && typeof sig.ease === 'string' && sig.ease && typeof sig.raison === 'string' && sig.raison.trim())) {
    err(fid, 'signature : { ease, raison } attendu');
  }
  const bare = stripComments(code);
  const colors = found(bare, COLOR);
  if (colors.length) err(fid, `couleur en dur ${colors.map(c => `« ${c} »`).join(', ')} : utiliser var(--…) ou T('--…')`);
  const clocks = found(bare, TIMELINE);
  if (clocks.length) err(fid, `timeline non finie ou non déterministe ${clocks.map(c => `« ${c} »`).join(', ')} (HyperFrames rend image par image)`);
  const eases = uniq([...bare.matchAll(EASE)].map(x => x[2])).filter(e => !(sig && e === sig.ease));
  if (eases.length) err(fid, `ease en dur ${eases.map(e => `« ${e} »`).join(', ')} : utiliser M.easeIn / M.easeOut, ou le déclarer dans signature.ease`);
  metas.push(m);
}

if (errors.length) {
  errors.forEach(e => console.error(e));
  console.error(`Build arrêté : ${errors.length} erreur(s).`);
  process.exit(1);
}

// Ordre d'affichage : catégorie, puis alphabétique, chaque variante 3D juste après sa version 2D
const rank = c => CATS.indexOf(c);
const base = id => id.replace(/-3d(?=-|$)/, '');
metas.sort((a, b) => rank(a.cat) - rank(b.cat) || base(a.id).localeCompare(base(b.id)) || !!a.three - !!b.three || a.id.localeCompare(b.id));

const bundle = ['/* motion-lib : fichier généré par scripts/library.mjs, ne pas éditer (sources : library/core.js, library/presets/). */',
  fs.readFileSync(path.join(LIB, 'core.js'), 'utf8'),
  ...metas.map(m => fs.readFileSync(path.join(PRESETS, m.id + '.js'), 'utf8'))].join('\n');
fs.mkdirSync(path.join(OUT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'dist/motion-lib.js'), bundle);

const cell = s => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
const reg = p => Object.entries(p || {}).map(([k, v]) => `\`${k}\`=${JSON.stringify(v)}`).join(', ').replace(/\|/g, '/') || '—';
const cats = CATS.filter(c => metas.some(m => m.cat === c));
const n3d = metas.filter(m => m.three).length;
let md = `# Catalogue des presets d'animation (${metas.length})\n\n`
  + 'Fichier généré par `scripts/library.mjs`, ne pas éditer. Un preset = `library/presets/<id>.js`. '
  + 'Chaque preset prend couleurs, polices et mouvement du style du projet (`3-montage/style/`). '
  + 'Monter : `<div data-preset="<id>">` dans un `.clip` ; réglages : `data-<clé>="…"` sur l\'élément ou un parent. ◆ = 3D (Three.js).\n';
md += '\n## Sommaire\n\n| Catégorie | Nombre | Presets |\n|---|---|---|\n';
for (const c of cats) {
  const l = metas.filter(m => m.cat === c);
  md += `| **${c}** | ${l.length} | ${l.map(m => `\`${m.id}\`${m.three ? ' ◆' : ''}`).join(', ')} |\n`;
}
md += `\nTotal : ${metas.length} presets, dont ${n3d} en 3D.\n`;
for (const c of cats) {
  md += `\n## ${c}\n\n| id | Nom | Effet | Usage | Durée | Réglages (data-…) |\n|---|---|---|---|---|---|\n`;
  for (const m of metas.filter(x => x.cat === c)) {
    md += `| \`${m.id}\`${m.three ? ' ◆' : ''} | ${cell(m.name)} | ${cell(m.desc)} | ${cell(m.use)} | ${m.duree} s | ${reg(m.params)} |\n`;
  }
}
fs.writeFileSync(path.join(OUT, 'CATALOG.md'), md);

for (const c of cats) console.log(`  ${c} : ${metas.filter(m => m.cat === c).length}`);
console.log(`OK ${metas.length} presets (${n3d} en 3D) → ${path.relative(process.cwd(), path.join(OUT, 'dist/motion-lib.js')) || '.'}, ${path.relative(process.cwd(), path.join(OUT, 'CATALOG.md'))}`);
