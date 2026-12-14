// Tests de la bibliothèque de presets : build (règles, catalogue) et moteur core.js.
// Lancer : node --test tests/library.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts/library.mjs');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// Lance le build, toujours vers une sortie temporaire (supprimée en fin de tests). Avec `only`, sur une copie
// temporaire des presets choisis ; sans, sur le dossier `dir` tel quel.
const TMPS = [];
after(() => TMPS.forEach(d => fs.rmSync(d, { recursive: true, force: true })));
function build(dir, only) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'library-'));
  TMPS.push(tmp);
  let presets = path.join(ROOT, dir);
  if (only) {
    presets = path.join(tmp, 'presets');
    fs.mkdirSync(presets);
    for (const id of only) fs.copyFileSync(path.join(ROOT, dir, id + '.js'), path.join(presets, id + '.js'));
  }
  const r = spawnSync(process.execPath, [SCRIPT, '--presets', presets, '--out', path.join(tmp, 'out')], { cwd: ROOT, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr, tmp };
}

const FX = 'tests/fixtures/presets';

test('ok-simple passe', () => assert.equal(build(FX, ['ok-simple']).code, 0));
test('couleur en dur refusée', () => {
  const r = build(FX, ['bad-color']);
  assert.equal(r.code, 1);
  assert.match(r.out, /ERREUR bad-color : couleur/);
});
test('Math.random refusé', () => {
  const r = build(FX, ['bad-random']);
  assert.equal(r.code, 1);
  assert.match(r.out, /ERREUR bad-random : timeline/);
});
test('ease en dur refusé', () => {
  const r = build(FX, ['bad-ease']);
  assert.equal(r.code, 1);
  assert.match(r.out, /ERREUR bad-ease : ease/);
});
test('ease signature déclaré accepté', () => assert.equal(build(FX, ['ok-signature']).code, 0));
test('une ligne par violation, rien n\'est écrit en cas d\'erreur', () => {
  const r = build(FX, ['bad-color', 'bad-ease', 'ok-simple']);
  assert.equal(r.code, 1);
  assert.equal(r.out.match(/^ERREUR /gm).length, 2);
  assert.ok(!fs.existsSync(path.join(r.tmp, 'out/CATALOG.md')));
});
test('bundle et catalogue écrits dans --out', () => {
  const r = build(FX, ['ok-simple', 'ok-signature']);
  assert.equal(r.code, 0, r.out);
  const js = fs.readFileSync(path.join(r.tmp, 'out/dist/motion-lib.js'), 'utf8');
  assert.match(js, /window\.MotionLib = /);
  assert.match(js, /register\('ok-simple'/);
  const md = fs.readFileSync(path.join(r.tmp, 'out/CATALOG.md'), 'utf8');
  assert.match(md, /\| id \| Nom \| Effet \| Usage \| Durée \| Réglages \(data-…\) \|/);
  assert.match(md, /\| `ok-simple` \| Témoin simple \| .* \| 3 s \| `texte`="Bonjour" \|/);
  assert.match(md, /\| \*\*Texte & titres\*\* \| 1 \|/);
});
test('réglage réservé refusé', () => {
  const r = build(FX, ['bad-reserved']);
  assert.equal(r.code, 1);
  assert.match(r.out, /^ERREUR bad-reserved : réglage réservé start$/m);
  assert.match(r.out, /^ERREUR bad-reserved : réglage réservé duration$/m);
  assert.equal(r.out.match(/^ERREUR /gm).length, 2);
});
test('commentaires ignorés par les règles', () => {
  const r = build(FX, ['ok-comment']);
  assert.equal(r.code, 0, r.out);
});
test('une URL dans une chaîne ne masque pas la suite de la ligne', () => {
  const r = build(FX, ['bad-after-url']);
  assert.equal(r.code, 1);
  assert.match(r.out, /ERREUR bad-after-url : couleur en dur « #123456 »/);
});
test('catalogue généré', () => {
  // Build des vrais presets dans une sortie temporaire : CATALOG.md et dist/ commités doivent être à jour
  const r = build('library/presets');
  assert.equal(r.code, 0, r.out);
  const md = fs.readFileSync(path.join(r.tmp, 'out/CATALOG.md'), 'utf8');
  const js = fs.readFileSync(path.join(r.tmp, 'out/dist/motion-lib.js'), 'utf8');
  assert.match(md, /\| `fond-uni` \|/);
  assert.match(js, /register\('fond-uni'/);
  assert.equal(read('library/CATALOG.md'), md, 'library/CATALOG.md périmé : lancer node scripts/library.mjs');
  assert.equal(read('library/dist/motion-lib.js'), js, 'library/dist/motion-lib.js périmé : lancer node scripts/library.mjs');
});

// ── Moteur core.js, chargé dans un vm avec un faux DOM et un faux GSAP ──
function el(attrs = {}, parent = null, cls = '') {
  return {
    attrs, parent, cls, innerHTML: '', dataset: attrs,
    getAttribute(k) { return this.attrs[k.replace(/^data-/, '')]; },
    closest(sel) {
      for (let e = this; e; e = e.parent) {
        const m = sel.match(/^\[data-([\w-]+)\]$/);
        if (m ? m[1] in e.attrs : sel === '.' + e.cls) return e;
      }
      return null;
    },
  };
}
function loadCore({ vars = {}, STYLE, STYLE_TOKENS, presets = [] } = {}) {
  const set = {};
  const tl = () => ({ added: [], add(s, at) { this.added.push([s, at]); return this; }, duration: () => 0 });
  const ctx = {
    STYLE, STYLE_TOKENS, devicePixelRatio: 1,
    gsap: { registerPlugin() {}, parseEase: () => x => x, timeline: tl },
    getComputedStyle: e => ({ getPropertyValue: n => ((e && e.vars) || vars)[n] || '' }),
    document: { documentElement: { style: { setProperty: (k, v) => { set[k] = v; }, removeProperty: k => { delete set[k]; } } }, querySelectorAll: () => presets },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('library/core.js'), ctx);
  return { ML: ctx.MotionLib, set, tl, ctx };
}

test('motion() : replis sans style', () => {
  const { ML } = loadCore();
  assert.deepEqual({ ...ML.motion() }, { easeIn: 'expo.out', easeOut: 'power2.in', dur: .6, stagger: .07, amort: .8 });
});
test('motion() : lu dans STYLE.mouvement', () => {
  const { ML } = loadCore({ STYLE: { mouvement: { ease_entree: 'power3.out', ease_sortie: 'sine.in', duree_entree_s: .5, stagger_s: .08, amortissement: 1 } } });
  assert.deepEqual({ ...ML.motion() }, { easeIn: 'power3.out', easeOut: 'sine.in', dur: .5, stagger: .08, amort: 1 });
});
test('mount : défauts < data-<clé> < over, M en 5e argument', () => {
  const { ML, tl } = loadCore({ STYLE: { mouvement: { duree_entree_s: .4 } } });
  let got;
  ML.register('x', () => ({ params: { texte: 'a', n: 1, on: true }, html: (p, esc) => `<b>${esc(p.texte)}</b>`, build(r, t, T, p, M) { got = { p: { ...p }, M }; } }));
  const host = el({ n: '5', on: 'non' });
  const root = el({}, host);
  const t = tl();
  assert.equal(ML.mount('x', root, t, { texte: '<z>' }), t);
  assert.deepEqual(got.p, { texte: '<z>', n: 5, on: false });
  assert.equal(got.M.dur, .4);
  assert.equal(root.innerHTML, '<b>&lt;z&gt;</b>');
});
test('mountAll : chaque [data-preset] au début de son .clip', () => {
  const clip = el({ start: '2.5' }, null, 'clip');
  const a = el({ preset: 'x' }, clip), b = el({ preset: 'x' });
  const { ML, tl } = loadCore({ presets: [a, b] });
  const seen = [];
  ML.register('x', () => ({ html: '', build(r) { seen.push(r); } }));
  const t = tl();
  assert.equal(ML.mountAll(undefined, t), t);
  assert.deepEqual(seen, [a, b]);
  assert.deepEqual(t.added.map(([, at]) => at), [2.5, 0]);
});
test('applyStyle : rien si style.css chargé, sinon STYLE_TOKENS', () => {
  let c = loadCore({ vars: { '--bg': '#000' }, STYLE_TOKENS: { bg: '#111' } });
  c.ML.applyStyle();
  assert.deepEqual(c.set, {});
  c = loadCore({ STYLE_TOKENS: { bg: '#111', '--accent': '#222' } });
  c.ML.applyStyle();
  assert.deepEqual(c.set, { '--bg': '#111', '--accent': '#222' });
  // --bg lu sur la cible donnée, pas sur la racine
  c = loadCore({ STYLE_TOKENS: { bg: '#111' } });
  const got = {}, target = { vars: { '--bg': '#000' }, style: { setProperty: (k, v) => { got[k] = v; } } };
  assert.equal(c.ML.applyStyle(target), 0);
  assert.deepEqual(got, {});
  const bare = { vars: {}, style: { setProperty: (k, v) => { got[k] = v; } } };
  assert.equal(c.ML.applyStyle(bare), 1);
  assert.deepEqual(got, { '--bg': '#111' });
});
test('kit.vie : fn(t, env) appelée tout de suite puis à chaque image, enveloppe entrée / vie / sortie', () => {
  const { ML } = loadCore();
  let k;
  ML.register('v', kit => { k = kit; return { html: '', build() {} }; });
  const calls = [], tw = {};
  const fake = { fromTo(o, from, to, at) { Object.assign(tw, { o, from, to, at }); return this; } };
  k.vie(fake, 3, (t, e) => calls.push([t, +e.toFixed(3)]), { M: { dur: .6, easeIn: 'x', easeOut: 'x' }, fin: .4 });
  assert.deepEqual(calls[0], [0, 0]);
  assert.equal(tw.to.duration, 3); assert.equal(tw.to.ease, 'none'); assert.equal(tw.at, 0);
  for (const t of [.3, 1.5, 2.7, 3]) { tw.o.t = t; tw.to.onUpdate(); }
  assert.deepEqual(calls.slice(1), [[.3, .5], [1.5, 1], [2.7, .7], [3, .4]]);
  assert.equal(typeof k.fondClair, 'function');
});
test('kit : T, M, threeKit, kit3d, ICON_BOLT, CURSOR', () => {
  const { ML } = loadCore({ vars: { '--accent': '#abc' } });
  let k;
  ML.register('y', kit => { k = kit; return { html: '', build() {} }; });
  for (const n of ['T', 'threeKit', 'kit3d', 'ICON_BOLT', 'CURSOR']) assert.ok(k[n], n);
  assert.equal(k.T('--accent'), '#abc');
  assert.equal(k.M.easeIn, 'expo.out');
  assert.ok('pixelRatio' in ML);
});
