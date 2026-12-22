// Navigateur sans fenêtre partagé par prevol.mjs, planche.mjs et rendre3d.mjs : celui que HyperFrames a déjà installé.
import fs from 'fs'; import http from 'http'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const H = os.homedir();
const cherche = (d, nom, n = 6) => { if (n < 0 || !fs.existsSync(d)) return null; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isFile() && e.name === nom) return p; if (e.isDirectory()) { const r = cherche(p, nom, n - 1); if (r) return r; } } return null; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
export async function ouvrir() {
  const caches = [process.env.npm_config_cache, path.join(H, '.npm'), process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'npm-cache')].filter(Boolean).map(c => path.join(c, '_npx')).filter(fs.existsSync);
  const pup = caches.flatMap(n => fs.readdirSync(n).map(x => path.join(n, x, 'node_modules/puppeteer-core/package.json'))).find(fs.existsSync);
  const exe = process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell', chrome = process.env.CHROME_PATH || cherche(path.join(H, '.cache/hyperframes/chrome'), exe);
  if (!pup || !chrome) throw new Error('Navigateur absent : lancer une fois « npx -y hyperframes@latest check » dans un projet, puis recommencer.');
  const m = await import(pathToFileURL(createRequire(pup).resolve('puppeteer-core')));
  return (m.default || m).launch({ executablePath: chrome, headless: 'shell', args: ['--no-sandbox', '--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
}
// Serveur local en lecture seule, limité au dossier du montage (les vidéos ont besoin des plages d'octets)
export const servir = dir => new Promise(ok => { const R = path.resolve(dir) + path.sep, s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.resolve(R, '.' + (u === '/' ? '/index.html' : u));
  if (!f.startsWith(R) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  const n = fs.statSync(f).size, h = { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  const a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : n - 1; r.writeHead(m ? 206 : 200, { ...h, 'Content-Length': b - a + 1, ...(m ? { 'Content-Range': `bytes ${a}-${b}/${n}` } : {}) }); fs.createReadStream(f, { start: a, end: b }).pipe(r);
}).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, fermer: () => { s.closeAllConnections?.(); s.close(); } })); });
// Taille du film, lue dans la composition
export const taille = dir => { const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), v = k => +(new RegExp(`data-${k}="(\\d+)"`).exec(h) || [])[1]; return { width: v('width') || 1920, height: v('height') || 1080 }; };
// Place le film à l'instant t, vidéos comprises
export const place = (p, t) => p.evaluate(async t => { const tl = Object.values(window.__timelines)[0]; tl.pause(); tl.seek(t, false);
  await Promise.all([...document.querySelectorAll('video')].map(v => { const s = +(v.dataset.start || 0), d = +(v.dataset.duration || 1e9), on = t >= s && t < s + d; v.style.visibility = on ? '' : 'hidden'; if (!on || !v.getClientRects().length) return; const c = t - s + .001; if (Math.abs(v.currentTime - c) < .002) return; return new Promise(r => { v.onseeked = r; setTimeout(r, 1500); v.currentTime = c; }); })); }, t);
