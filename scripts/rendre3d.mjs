#!/usr/bin/env node
// rendre3d.mjs <dossier-scène> <sortie.mp4> <durée s> [ips=30] : pré-rend une scène Three.js en MP4, à monter ensuite comme une vidéo.
// La scène expose window.__draw(t), window.__pret = true quand elle est prête, et un <canvas id="c"> (preserveDrawingBuffer: true).
import { spawn } from 'child_process'; import { ouvrir, servir, taille } from './navigateur.mjs';
const [dir, sortie, duree, ips = 30] = process.argv.slice(2); if (!duree) { console.error('usage : rendre3d.mjs <dossier-scène> <sortie.mp4> <durée> [ips]'); process.exit(2); }
const s = await servir(dir), b = await ouvrir(), t0 = Date.now(), N = Math.round(duree * ips);
try { const p = await b.newPage(); const panne = new Promise((_, non) => p.on('pageerror', e => non(new Error('Scène en erreur : ' + e.message)))); panne.catch(() => {}); await p.setViewport(taille(dir)); await p.goto(s.url); await Promise.race([panne, p.waitForFunction('window.__pret', { timeout: 60000, polling: 100 })]);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(ips), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '13', '-preset', 'fast', '-g', '15', '-pix_fmt', 'yuv420p', sortie], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < N; i++) { const u = await p.evaluate(t => { window.__draw(t); return document.getElementById('c').toDataURL('image/jpeg', .97); }, i / ips); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); process.exitCode = await new Promise(r => ff.on('close', r)); console.log(N, 'images en', ((Date.now() - t0) / 1000).toFixed(1), 's →', sortie);
} finally { await b.close(); s.fermer(); }
