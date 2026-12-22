#!/usr/bin/env node
// planche.mjs <3-montage> <sortie.jpg> <t1,t2,…> : images du film aux instants donnés, sans rendu
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { ouvrir, servir, taille, place } from './navigateur.mjs';
const [dir, sortie, ts] = process.argv.slice(2); if (!ts) { console.error('usage : planche.mjs <3-montage> <sortie.jpg> <t1,t2,…>'); process.exit(2); }
const V = taille(dir), s = await servir(dir), b = await ouvrir(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'planche-')); let n = 0;
try { const p = await b.newPage(); p.on('pageerror', e => console.log('ERREUR', e.message)); p.on('response', r => r.status() === 404 && console.log('ABSENT', r.url()));
  await p.setViewport(V); await p.goto(s.url); await p.waitForFunction(() => !!(window.__timelines && Object.values(window.__timelines)[0]), { timeout: 20000, polling: 100 }); await p.evaluate(() => document.fonts.ready);
  for (const t of ts.split(',').map(Number)) { await place(p, t); await new Promise(r => setTimeout(r, 60)); await p.screenshot({ path: path.join(tmp, String(n++).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
  const c = n > 4 ? 3 : n > 1 ? 2 : 1; execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, '%03d.jpg'), '-vf', `scale=${n > 1 ? V.width / 2 : V.width}:-2,tile=${c}x${Math.ceil(n / c)}`, '-frames:v', '1', '-q:v', '3', sortie]); console.log(n, 'images →', sortie);
} finally { await b.close(); s.fermer(); fs.rmSync(tmp, { recursive: true }); }
