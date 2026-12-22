#!/usr/bin/env node
// prevol.mjs <3-montage> [--sortie dossier] [--navigateurs 3] : parcourt index.html comme un film, SANS rendu, et relève les défauts que les personas sanctionnent.
// Code de sortie : 0 = rendu autorisé, 1 = au moins un bloquant ou un majeur, 2 = panne du contrôle.
import fs from 'fs'; import path from 'path'; import { ouvrir, servir, taille, place } from './navigateur.mjs';
const A = process.argv.slice(2), projet = path.resolve(A[0] || '.'), iS = A.indexOf('--sortie'), OUT = iS > 0 ? path.resolve(A[iS + 1]) : path.join(path.basename(projet) === '3-montage' ? path.dirname(projet) : projet, '4-controle/prevol');
const R = { texte: 36, titre0: 1.5, vide: .3, fige: 1.5, opaciteMin: .75, largeurMin: .4, lectureBase: .5, lectureMot: .2 };
const NAV = Math.max(1, +(A[A.indexOf('--navigateurs') + 1] || 0) || 3), bs = [], V = taille(projet), srv = await servir(projet), ouvre = async () => { const x = await ouvrir(); bs.push(x); return x; };
const D = []; const note = (g, code, t0, t1, msg) => D.push({ g, code, t0: +t0.toFixed(2), t1: +t1.toFixed(2), msg });
try {
 const prepare = async () => {
  const p = await (await ouvre()).newPage(); await p.setViewport({ ...V, deviceScaleFactor: .25 });
  const err = []; p.on('pageerror', e => err.push(String(e.message || e)));
  await p.goto(srv.url, { waitUntil: 'load', timeout: 60000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => !!(window.__timelines && Object.values(window.__timelines)[0]), { timeout: 8000, polling: 100 }).catch(async e => { throw new Error("timeline absente. gsap=" + await p.evaluate(() => typeof gsap) + " erreurs=" + err.join(" ; ")); });
  
  const info = await p.evaluate(() => {
    const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}#grain{display:none!important}'; document.head.append(st);
    const tl = Object.values(window.__timelines)[0], root = document.querySelector('[data-composition-id]'); window.__tl = tl;
    const PV = window.__PV = { ids: new Map(), el: new Map(), n: 0 }; [root, ...root.querySelectorAll('*')].forEach(e => PV.ids.set(e, ++PV.n));
    const coul = s => { const x = (s.match(/[\d.]+/g) || []).map(Number); return x.length > 3 ? x[3] : x.length ? 1 : 0; };
    // feuilles de texte : éléments qui portent directement du texte
    const bloc = e => { while (e.parentElement && (/^(SPAN|B|I|U|EM|STRONG|TSPAN)$/i.test(e.tagName)) && getComputedStyle(e).position !== 'absolute' && e.parentElement !== root) e = e.parentElement; return e; };
    PV.lit = () => { const vus = new Map(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const n = w.currentNode, s = n.textContent.trim(); if (!s) continue; const e = n.parentElement; if (/^(SCRIPT|STYLE|DEFS|TITLE)$/i.test(e.tagName)) continue;
        let o = 1; for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') { o = 0; break; } o *= +c.opacity; if (o < .05) break; }
        if (o < .05 || coul(getComputedStyle(e).color) < .05) continue;
        const r = document.createRange(); r.selectNodeContents(n); let q = r.getBoundingClientRect(); { let l = q.left, h = q.top, d = q.right, b = q.bottom; /* un masque (overflow caché) coupe le texte : on ne garde que la partie visible */ for (let x = e; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflow !== 'visible') { const m = x.getBoundingClientRect(); l = Math.max(l, m.left); h = Math.max(h, m.top); d = Math.min(d, m.right); b = Math.min(b, m.bottom); } if (d <= l || b <= h) continue; if (b - h < q.height * .35) continue; q = new DOMRect(l, h, d - l, b - h); } if (q.width < 3 || q.height < 3 || q.right < 0 || q.bottom < 0 || q.left > innerWidth || q.top > innerHeight) continue;
        const ech = e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth : 1, px = parseFloat(getComputedStyle(e).fontSize) * (ech || 1), B = bloc(e); if (!PV.ids.has(B)) PV.ids.set(B, ++PV.n); PV.el.set(PV.ids.get(B), B);
        /* boîte de police plus haute que l'encre (écritures manuscrites) : ramenée à 1,1 fois le corps */ { const enc = px * 1.1; if (q.height > enc) q = new DOMRect(q.left, q.top + (q.height - enc) / 2, q.width, enc); }
        const id = PV.ids.get(B), v = vus.get(id), l = [q.left, q.top, q.right, q.bottom];
        // recouvrement : un autre élément opaque passe-t-il devant le texte ?
        let cache = 0; for (const fx of [.06, .5, .94]) { const X = q.left + q.width * fx, Y = q.top + q.height * .5; if (X < 0 || Y < 0 || X >= innerWidth || Y >= innerHeight) continue; const h = document.elementFromPoint(X, Y); if (h && h !== e && !e.contains(h) && !h.contains(e)) { let hh = h, oo = 1; for (let x = h; x && x !== document.documentElement; x = x.parentElement) oo *= +getComputedStyle(x).opacity; const c = getComputedStyle(hh); if (oo > .6 && (coul(c.backgroundColor) > .8 || /^IMG$/i.test(hh.tagName))) cache++; } }
        if (v) { v.s += ' ' + s; v.r = [Math.min(v.r[0], l[0]), Math.min(v.r[1], l[1]), Math.max(v.r[2], l[2]), Math.max(v.r[3], l[3])]; v.o = Math.max(v.o, o); v.px = Math.max(v.px, px); v.min = Math.min(v.min, px); v.c += cache; v.l.push(l); }
        else vus.set(id, { id, sel: (B.id ? '#' + B.id : B.className && typeof B.className === 'string' ? '.' + B.className.split(' ')[0] : B.tagName.toLowerCase()), s, r: l, l: [l], o, px, min: px, c: cache }); }
      return [...vus.values()]; };
    // deux textes se gênent seulement si les deux sont peints au même endroit : ni coupés (clip-path), ni séparés par un fond opaque
    PV.genes = (ia, ic, pts) => { const A = PV.el.get(ia), B = PV.el.get(ic); if (!A || !B) return true; if (A.contains(B) || B.contains(A)) return false;
      return pts.some(([X, Y]) => { if (X < 0 || Y < 0 || X >= innerWidth || Y >= innerHeight) return false; const p = document.elementsFromPoint(X, Y), i = p.findIndex(h => A.contains(h)), j = p.findIndex(h => B.contains(h)); if (i < 0 || j < 0) return false;
        const bas = i > j ? A : B; for (let k = Math.min(i, j); k < Math.max(i, j); k++) { const h = p[k]; if (h.contains(bas)) continue; let o = 1; for (let x = h; x && x !== document.documentElement; x = x.parentElement) o *= +getComputedStyle(x).opacity; if (o > .6 && (coul(getComputedStyle(h).backgroundColor) > .8 || /^IMG$/i.test(h.tagName))) return false; } return true; }); };
    let P = null; try { P = Object.values(C.P || {}); } catch { }
    return { fin: +(root.dataset.duration || tl.duration()), P: P && P.every(x => typeof x === 'number') ? P : [] };
  });
  return { p, info, err }; };
  const pages = await Promise.all(Array.from({ length: NAV }, prepare)), info = pages[0].info; for (const e of pages[0].err) note('bloquant', 'erreur-js', 0, 0, e.slice(0, 200));
  const FIN = info.fin, PJ = path.join(projet, 'plans.json'), PL = info.P.length ? info.P : fs.existsSync(PJ) ? JSON.parse(fs.readFileSync(PJ, 'utf8')).plans.map(x => x.debut) : [0], plan = t => { let k = 0; PL.forEach((x, i) => { if (t >= x - .001) k = i; }); return k + 1; };
  fs.mkdirSync(OUT, { recursive: true });
  const brut = async p => p.evaluate(async ([s, W, H]) => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + s; await i.decode(); const c = window.__cv || (window.__cv = new OffscreenCanvas(W, H)), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, N = W * H, q = new Uint8Array(N); for (let k = 0; k < N; k++) q[k] = (d[k * 4] * 3 + d[k * 4 + 1] * 6 + d[k * 4 + 2]) / 10;
      let diff = 0, max = 0; if (window.__av) for (let k = 0; k < N; k++) { const e = Math.abs(q[k] - window.__av[k]); diff += e; if (e > 12) max++; } window.__av = q;
      let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const k = y * W + x, e = Math.max(Math.abs(q[k] - q[k - 2]), Math.abs(q[k] - q[k - 2 * W])); if (e > 14) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      return { diff: diff / N, bouge: max / N, n: n / N, b: [x0 * 4, y0 * 4, x1 * 4, y1 * 4] }; }, [await p.screenshot({ type: 'jpeg', quality: 80, encoding: 'base64', optimizeForSpeed: true }), Math.round(V.width / 4), Math.round(V.height / 4)]);
  // 1. passe image + texte, 5 fois par seconde
  const pas = .2, I = [], T = new Map(), NI = Math.ceil(FIN / pas - 1e-6), debut = Date.now();
  const tranche = async (p, i0, i1) => { const I = [], T = new Map(); if (i0) { await place(p, (i0 - 1) * pas); await brut(p); }
  for (let i = i0; i < i1; i++) { const t = +(i * pas).toFixed(3), l = (await place(p, t), await p.evaluate(() => __PV.lit())), im = await brut(p); I.push({ t, ...im, texte: l.filter(x => x.o > .5).length });
    for (const x of l) { const e = T.get(x.id) || { ...x, v: [] }; e.v.push([t, x.o, x.px, x.c, x.min]); if (x.s.length > e.s.length) e.s = x.s; T.set(x.id, e); }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j]; if (Math.min(a.o, c.o) < .25) continue; let S = 0; const pts = []; for (const u of a.l) for (const v of c.l) { const w = Math.min(u[2], v[2]) - Math.max(u[0], v[0]), h = Math.min(u[3], v[3]) - Math.max(u[1], v[1]); if (w > 8 && h > .3 * Math.min(u[3] - u[1], v[3] - v[1])) { S += w * h; const x = Math.max(u[0], v[0]), y = Math.max(u[1], v[1]) + h / 2; pts.push([x + w * .2, y], [x + w * .5, y], [x + w * .8, y]); } } if (S > 300 && await p.evaluate((i, j, q) => __PV.genes(i, j, q), a.id, c.id, pts)) { const k = a.id + '-' + c.id; (T.sup ||= new Map()); const z = T.sup.get(k) || { a: a.s, c: c.s, t: [] }; z.t.push(t); T.sup.set(k, z); } } }
  return { I, T }; };
  T.sup = new Map(); for (const x of await Promise.all(pages.map((q, k) => tranche(q.p, Math.round(NI * k / NAV), Math.round(NI * (k + 1) / NAV))))) { I.push(...x.I); for (const [k, e] of x.T) { const a = T.get(k); if (a) { a.v.push(...e.v); if (e.s.length > a.s.length) a.s = e.s; } else T.set(k, e); } for (const [k, z] of x.T.sup || []) { const a = T.sup.get(k); if (a) a.t.push(...z.t); else T.sup.set(k, z); } }
  const suites = (f, min) => { const o = []; let s = null; I.forEach((x, i) => { if (f(x, i)) { s ??= x.t; } else if (s !== null) { if (x.t - s >= min - .001) o.push([s, x.t]); s = null; } }); if (s !== null && FIN - s >= min) o.push([s, FIN]); return o; };
  const voulu = t => { try { return (info.fixes || []).some(([a, z]) => t >= a && t <= z); } catch { return false; } };
  const cfg = path.join(projet, 'prevol.json'); const C = fs.existsSync(cfg) ? JSON.parse(fs.readFileSync(cfg)) : {}; info.fixes = C.figes_voulus || [];
  for (const [a, z] of suites(x => x.n < .004, R.vide)) note(z - a > .6 ? 'bloquant' : 'majeur', 'ecran-vide', a, z, `rien à l'écran pendant ${(z - a).toFixed(1)} s`);
  for (const [a, z] of suites((x, i) => i > 0 && x.bouge < .0004 && x.diff < .12, R.fige)) if (!voulu((a + z) / 2)) note(z - a > 2.5 ? 'majeur' : 'mineur', 'image-figee', a - pas, z, `aucun mouvement pendant ${(z - a + pas).toFixed(1)} s`);
  for (const [a, z] of suites(x => x.n >= .004 && (x.b[2] - x.b[0]) / V.width < R.largeurMin && (x.b[3] - x.b[1]) / V.height < .6, 1.4)) note('majeur', 'cadre-peu-rempli', a, z, `le contenu occupe moins de ${R.largeurMin * 100} % de la largeur`);
  for (const [a, z] of suites(x => x.n >= .004 && Math.abs((x.b[0] + x.b[2]) / 2 - V.width / 2) > V.width * .156, 1.4)) note('majeur', 'decentre', a, z, 'tout le contenu est d\'un seul côté du cadre');
  // 2. textes : taille, pâleur, durée de lecture, recouvrement
  let titre = false;
  for (const e of T.values()) { const pl = e.v.filter(x => x[1] > .6), s = e.s.replace(/\s+/g, ' ').slice(0, 60); if (!pl.length) { const f = e.v.filter(x => x[1] > .15); if (f.length * pas > 1) note('majeur', 'texte-pale', f[0][0], f.at(-1)[0], `« ${s} » ne dépasse jamais 60 % d'opacité`); continue; }
    const t0 = pl[0][0], t1 = pl.at(-1)[0], px = Math.max(...pl.map(x => x[2])), dv = pl.length * pas, nb = s.replace(/(?:^|(?<= ))\S(?: \S(?= |$)){3,}/g, m => Array(Math.max(1, Math.round(m.split(' ').length / 5))).fill('mot').join(' ')) /* texte animé lettre par lettre : 5 lettres = 1 mot */ .split(' ').filter(w => /[\wÀ-ÿ]/.test(w)).length;
    if (t0 <= R.titre0 && px >= 64) titre = true;
    if (px < R.texte - .5 && dv > .6) note(px < 28 ? 'majeur' : 'mineur', 'texte-petit', t0, t1, `« ${s} » ${Math.round(px)} px (minimum ${R.texte})`);
    const pal = e.v.filter(x => x[1] > .15 && x[1] < R.opaciteMin).length * pas; if (pal > 1.2) note('mineur', 'texte-pale', e.v[0][0], t1, `« ${s} » pâle pendant ${pal.toFixed(1)} s`);
    if (nb && dv < R.lectureBase + R.lectureMot * nb && t1 < FIN - .5) note(nb > 2 && dv < .6 * (R.lectureBase + R.lectureMot * nb) ? 'majeur' : 'mineur', 'lecture-trop-courte', t0, t1, `« ${s} » visible ${dv.toFixed(1)} s pour ${nb} mots`);
    const ca = pl.filter(x => x[3] > 0).length * pas; if (ca >= .6 && ca < dv * .98) note('majeur', 'texte-recouvert', pl.find(x => x[3] > 0)[0], t1, `« ${s} » caché en partie pendant ${ca.toFixed(1)} s`); }
  if (!titre) note('majeur', 'accroche', 0, R.titre0, `aucun titre d'au moins 64 px lisible avant ${R.titre0} s`);
  for (const z of (T.sup || new Map()).values()) note(z.t.length > 2 ? 'bloquant' : 'majeur', 'textes-superposes', z.t[0], z.t.at(-1) + pas, `« ${z.a.slice(0, 36)} » sur « ${z.c.slice(0, 36)} »`);
  // 3. raccords : 30 images/s autour de chaque changement de plan (flash = disparaît puis revient)
  const raccord = async (p, c) => { const H = new Map(); let k = 0; for (let t = Math.max(0, c - .5); t < Math.min(FIN, c + .8); t += 1 / 30, k++) for (const x of await p.evaluate(t => { __tl.seek(t, false); return __PV.lit().map(x => [x.id, x.o, x.s]); }, t)) { const h = H.get(x[0]) || { s: x[2], o: {} }; h.o[k] = x[1]; H.set(x[0], h); }
    for (const h of H.values()) { const v = Array.from({ length: k }, (_, i) => h.o[i] || 0); for (let i = 1; i < k - 1; i++) { const av = Math.max(...v.slice(Math.max(0, i - 3), i)), ap = Math.max(...v.slice(i + 1, i + 12)); if (v[i] < .3 && av > .7 && ap > .7) { note('bloquant', 'flash', c - .5 + i / 30, c - .5 + i / 30 + .1, `« ${h.s.slice(0, 40)} » disparaît puis revient`); break; } } } };
  const file = PL.slice(1); await Promise.all(pages.map(async q => { while (file.length) await raccord(q.p, file.shift()); }));
  // 4. chiffres à l'écran jamais dits par la voix
  const tr = path.join(projet, 'assets/audio/tr.json'); if (fs.existsSync(tr)) { const dit = JSON.parse(fs.readFileSync(tr)).transcription.map(x => x.text).join('').replace(/[\s.,\u202f\u00a0]/g, ''), ok = new Set((C.chiffres_verifies || []).map(String)), vus = new Set(); for (const e of T.values()) for (const n of e.s.match(/\d[\d\s\u202f\u00a0]*/g) || []) { const c = n.replace(/\D/g, ''); if (c.length > 1 && !dit.includes(c) && !ok.has(c) && !vus.has(c)) { vus.add(c); note('mineur', 'chiffre-non-dit', e.v[0][0], e.v.at(-1)[0], `« ${c} » est écrit mais jamais dit : le vérifier, puis l'ajouter à prevol.json`); } } }
  const O = { bloquant: 0, majeur: 1, mineur: 2 }; D.sort((a, b) => O[a.g] - O[b.g] || a.t0 - b.t0); const nb = g => D.filter(x => x.g === g).length;
  const md = [`# Pré-vol : ${path.basename(projet)}`, '', `${FIN} s · ${PL.length} plans · contrôlé en ${Math.round((Date.now() - debut) / 1000)} s · **${nb('bloquant')} bloquants, ${nb('majeur')} majeurs, ${nb('mineur')} mineurs**`, '', nb('bloquant') + nb('majeur') ? '**RENDU INTERDIT** tant qu\'il reste un bloquant ou un majeur.' : '**RENDU AUTORISÉ.**', '', '| Gravité | Plan | Instant | Défaut | Détail |', '|---|---|---|---|---|', ...D.map(x => `| ${x.g} | ${plan(x.t0 + .05)} | ${x.t0}-${x.t1} s | ${x.code} | ${x.msg.replace(/\|/g, '/')} |`)].join('\n');
  fs.writeFileSync(path.join(OUT, 'prevol.md'), md + '\n'); fs.writeFileSync(path.join(OUT, 'prevol.json'), JSON.stringify({ fin: FIN, plans: PL, defauts: D }, null, 1));
  const cpt = {}; D.forEach(x => cpt[x.g + ' ' + x.code] = (cpt[x.g + ' ' + x.code] || 0) + 1); console.log(md.split('\n').slice(2, 5).join('\n')); console.log(cpt); console.log('Rapport :', path.join(OUT, 'prevol.md'));
  process.exitCode = nb('bloquant') + nb('majeur') ? 1 : 0;
} catch (e) { console.error(e); process.exitCode = 2; } finally { await Promise.all(bs.map(x => x.close())); srv.fermer(); }
