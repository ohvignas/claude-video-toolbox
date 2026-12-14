// Logo tracé : un trait lumineux dessine les contours du logo du style, puis le logo se remplit et la lueur s'installe.
// Le logo vient du style (style/logos/, repli assets/logo.png du plugin ; MotionLib.precharger() le charge et détoure un fond blanc).
// Contours : calculés sur le logo lui-même (marching squares sur 160 points : silhouette + formes intérieures), donc valables pour
// n'importe quel PNG ou SVG (un .svg est rastérisé à 1024 px) ; sans lecture possible des pixels, repli : rectangle arrondi aux dimensions du logo.
// Entrée : le trait s'écrit (au plus 1,4 s, M.easeIn, silhouette puis détails décalés de M.stagger × 2), une étincelle en pointe de trait ;
// le logo se remplit (floue 8 → 0 px, ×1,04 → 1, M.dur, M.easeIn) et le trait s'efface. Vie : halo d'accent qui respire (période 4 s),
// push-in 1,5 %/s (au plus 5 %). Sortie : fondu flou 8 px (M.easeOut).
MotionLib.register('logo-trace', ({ span, vie, esc, logo }) => ({
  cat: 'Logo & marque', name: 'Logo tracé', duree: 4.5,
  use: 'Ouverture ou signature de fin : le logo s\'écrit au trait lumineux avant de se remplir',
  desc: 'Trait d\'accent clair (≈ 1 % de la largeur du logo) qui suit les contours du logo du style (silhouette + formes intérieures, calculés sur 160 points) en ≤ 1,4 s (M.easeIn), étincelle en pointe ; remplissage du logo (flou 8 px → 0, M.dur) puis trait effacé ; halo qui respire (4 s), push-in 1,5 %/s (≤ 5 %), ligne de texte optionnelle (≥ --texte-min) ; sortie floue 8 px (M.easeOut). Logo : style/logos/, repli du plugin ; PNG à fond blanc détouré, SVG rastérisé.',
  params: { texte: '' },
  html: (p, esc) => `<div class="lg lt"><i class="lg-halo"></i><div class="lg-stage" style="--r:${(logo.get() || { ratio: 1 }).ratio}"><canvas class="lg-c"></canvas><svg class="lg-svg lt-svg" aria-hidden="true"></svg></div>${p.texte ? `<div class="lg-n">${esc(p.texte)}</div>` : ''}</div>`,
  build(r, tl, _T, p, M) {
    const $ = s => r.querySelector(s), box = $('.lg'), stage = $('.lg-stage'), cv = $('.lg-c'), svg = $('.lt-svg'), halo = $('.lg-halo'), nm = $('.lg-n');
    const D = span(r, tl, 4.5), l = logo.into(cv) || { ratio: 1, rayon: .2, canvas: null };
    // ── Contours : marching squares sur la grille G (alpha = silhouette, luminance seuillée par Otsu = formes intérieures)
    const G = 160, gw = l.ratio >= 1 ? G : Math.round(G * l.ratio), gh = l.ratio >= 1 ? Math.round(G / l.ratio) : G, GW = gw + 2, GH = gh + 2;   // grille bordée d'une case vide : la silhouette se ferme
    const lissage = pts => {   // courbe passant par les milieux des segments (coins légèrement arrondis)
      const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = n => n.toFixed(2), n = pts.length;
      let d = `M${m(pts[n - 1], pts[0]).map(f).join(' ')}`;
      pts.forEach((q, i) => { const e = m(q, pts[(i + 1) % n]); d += `Q${f(q[0])} ${f(q[1])} ${f(e[0])} ${f(e[1])}`; });
      return d + 'Z';
    };
    const rdp = (pts, eps) => {   // Douglas-Peucker (polyligne ouverte)
      if (pts.length < 3) return pts;
      const [a, b] = [pts[0], pts[pts.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      let im = 0, dm = 0;
      for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / L; if (d > dm) { dm = d; im = i; } }
      return dm > eps ? rdp(pts.slice(0, im + 1), eps).slice(0, -1).concat(rdp(pts.slice(im), eps)) : [a, b];
    };
    function contours(F, ok, iso) {
      const segs = [], key = (t, x, y) => t + x + ',' + y;
      const val = (x, y) => F[y * GW + x], pt = (x0, y0, x1, y1) => { const a = val(x0, y0), b = val(x1, y1), t = (iso - a) / ((b - a) || 1e-6); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; };
      for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) {
        if (ok && !(ok[y * GW + x] && ok[y * GW + x + 1] && ok[(y + 1) * GW + x] && ok[(y + 1) * GW + x + 1])) continue;
        const i = (val(x, y) > iso ? 8 : 0) | (val(x + 1, y) > iso ? 4 : 0) | (val(x + 1, y + 1) > iso ? 2 : 0) | (val(x, y + 1) > iso ? 1 : 0);
        const E = { T: [key('h', x, y), pt(x, y, x + 1, y)], R: [key('v', x + 1, y), pt(x + 1, y, x + 1, y + 1)], B: [key('h', x, y + 1), pt(x, y + 1, x + 1, y + 1)], L: [key('v', x, y), pt(x, y, x, y + 1)] };
        const tab = { 1: ['LB'], 2: ['BR'], 3: ['LR'], 4: ['TR'], 5: ['TL', 'BR'], 6: ['TB'], 7: ['TL'], 8: ['TL'], 9: ['TB'], 10: ['TR', 'LB'], 11: ['TR'], 12: ['LR'], 13: ['BR'], 14: ['LB'] }[i] || [];
        tab.forEach(s => segs.push([E[s[0]], E[s[1]]]));
      }
      const by = new Map(); segs.forEach((s, i) => s.forEach(e => { if (!by.has(e[0])) by.set(e[0], []); by.get(e[0]).push(i); }));
      const used = new Uint8Array(segs.length), out = [];
      for (let i = 0; i < segs.length; i++) {
        if (used[i]) continue; used[i] = 1;
        const line = [segs[i][0][1], segs[i][1][1]]; let end = segs[i][1][0], guard = 0;
        for (;;) {
          const nx = (by.get(end) || []).find(j => !used[j]); if (nx == null || guard++ > 20000) break;
          used[nx] = 1; const s = segs[nx], o = s[0][0] === end ? s[1] : s[0]; line.push(o[1]); end = o[0];
        }
        out.push(line);
      }
      return out;
    }
    const traces = [];   // [{ d, len }]
    try {
      if (!l.canvas) throw 0;
      const tmp = document.createElement('canvas'); tmp.width = GW; tmp.heiGHt = GH;
      const c = tmp.getContext('2d', { willReadFrequently: true }); c.drawImage(l.canvas, 1, 1, GW - 2, GH - 2);
      const px = c.getImageData(0, 0, GW, GH).data, A = new Float32Array(GW * GH), Y = new Float32Array(GW * GH), ok = new Uint8Array(GW * GH);
      for (let i = 0; i < GW * GH; i++) { A[i] = px[i * 4 + 3] / 255; Y[i] = (.2126 * px[i * 4] + .7152 * px[i * 4 + 1] + .0722 * px[i * 4 + 2]) / 255; ok[i] = A[i] > .92 ? 1 : 0; }
      // Seuil de luminance (Otsu) sur les pixels opaques
      const hist = new Float32Array(32); let tot = 0; for (let i = 0; i < GW * GH; i++) if (ok[i]) { hist[Math.min(31, Y[i] * 32 | 0)]++; tot++; }
      let sumAll = 0; hist.forEach((v, i) => sumAll += v * i); let wB = 0, sB = 0, best = 0, bi = -1;
      for (let i = 0; i < 32; i++) { wB += hist[i]; if (!wB || wB === tot) continue; sB += hist[i] * i; const mB = sB / wB, mF = (sumAll - sB) / (tot - wB), v = wB * (tot - wB) * (mB - mF) ** 2; if (v > best) { best = v; bi = i; } }
      const sets = [[contours(A, null, .5), 0]];
      if (bi >= 0 && best / (tot * tot) > .01) sets.push([contours(Y, ok, (bi + 1) / 32), 1]);
      sets.forEach(([cs, detail]) => cs.forEach(line => {
        if (line.length < 18) return;
        // Boucle fermée : coupée au point le plus éloigné du départ, chaque moitié simplifiée
        let m = 0, dm = 0; line.forEach((q, i) => { const d = Math.hypot(q[0] - line[0][0], q[1] - line[0][1]); if (d > dm) { dm = d; m = i; } });
        const s = rdp(line.slice(0, m + 1), .35).slice(0, -1).concat(rdp(line.slice(m).concat([line[0]]), .35).slice(0, -1)); if (s.length < 5) return;
        traces.push({ d: lissage(s), detail });
      }));
    } catch (e) { /* pixels illisibles : repli rectangle arrondi */ }
    if (!traces.length) { const rr = Math.min(GW, GH) * (l.rayon || .2); traces.push({ d: `M${rr} 1H${GW - rr}Q${GW - 1} 1 ${GW - 1} ${rr}V${GH - rr}Q${GW - 1} ${GH - 1} ${GW - rr} ${GH - 1}H${rr}Q1 ${GH - 1} 1 ${GH - rr}V${rr}Q1 1 ${rr} 1Z`, detail: 0 }); }
    svg.setAttribute('viewBox', `1 1 ${gw} ${gh}`);
    svg.innerHTML = traces.map(t => `<path d="${t.d}"/>`).join('') + '<circle class="lt-spark" r="1.7" cx="-9" cy="-9"/>';
    const paths = [...svg.querySelectorAll('path')], spark = svg.querySelector('.lt-spark');
    // ── Montage
    const dIn = Math.min(M.dur, D / 4), draw = Math.min(1.4, D * .3), dOut = Math.min(.5, D / 6), st = M.stagger * 2, o = { u: 0 };
    tl.fromTo(paths, { drawSVG: '0%' }, { drawSVG: '100%', duration: draw, ease: M.easeIn, stagger: i => traces[i].detail ? st : 0 }, .1)
      .fromTo(o, { u: 0 }, { u: 1, duration: draw, ease: M.easeIn, onUpdate() {   // étincelle en pointe du trait principal
        const L = paths[0].getTotalLength(), q = paths[0].getPointAtLength(Math.max(0, o.u * L - .01));
        spark.setAttribute('cx', q.x.toFixed(2)); spark.setAttribute('cy', q.y.toFixed(2)); spark.style.opacity = o.u < .995 ? 1 : 0;
      } }, .1)
      .fromTo(cv, { opacity: 0, filter: 'blur(8px)', scale: 1.04 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dIn, ease: M.easeIn }, .1 + draw * .8)
      .to(paths, { opacity: 0, duration: dIn, ease: M.easeOut }, .1 + draw * .8 + dIn * .6)
      .fromTo(svg, { filter: 'drop-shadow(0 0 2px var(--accent))' }, { filter: 'drop-shadow(0 0 5px var(--accent-light))', duration: draw, ease: 'none' }, .1)
      .to([stage, nm].filter(Boolean), { opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    if (nm) tl.fromTo(nm, { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .1 + draw + .1);
    vie(tl, D, (t, e) => {
      gsap.set(halo, { opacity: e * (.8 + .2 * Math.sin(2 * Math.PI * t / 4)) * Math.min(1, t / (draw + .2)), scale: .9 + .1 * e });
      gsap.set(box, { scale: 1 + Math.min(.05, .015 * t) });
    }, { M });
  },
}));
