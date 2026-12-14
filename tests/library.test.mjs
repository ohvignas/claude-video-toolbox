// Tests de la bibliothèque de presets : build (règles, catalogue) et moteur core.js.
// Lancer : node --test tests/library.test.mjs
import { test } from 'node:test';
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

// Lance le build. Avec `only`, sur une copie temporaire des presets choisis (sortie temporaire) ;
// sans, sur le dossier réel (sortie par défaut : library/).
function build(dir, only) {
  const args = [SCRIPT];
  let tmp;
  if (only) {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'library-'));
    fs.mkdirSync(path.join(tmp, 'presets'));
    for (const id of only) fs.copyFileSync(path.join(ROOT, dir, id + '.js'), path.join(tmp, 'presets', id + '.js'));
    args.push('--presets', path.join(tmp, 'presets'), '--out', path.join(tmp, 'out'));
  } else args.push('--presets', path.join(ROOT, dir));
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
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
test('catalogue généré', () => {
  const r = build('library/presets');
  assert.equal(r.code, 0, r.out);
  assert.match(read('library/CATALOG.md'), /\| `fond-uni` \|/);
  assert.match(read('library/dist/motion-lib.js'), /register\('fond-uni'/);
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
    getComputedStyle: () => ({ getPropertyValue: n => vars[n] || '' }),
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
