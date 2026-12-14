// Bandes halftone : bandes de trame d'imprimerie (points dont la taille grossit vers le centre de la bande)
// qui traversent le cadre de haut en bas.
// Entrée : les bandes apparaissent (M.dur, M.easeIn). Vie : chaque bande traverse en « traversee » s (linéaire),
// les bandes sont réparties à intervalles égaux et se suivent sans fin sur la durée du clip (position calculée du temps).
// Sortie : elles s'effacent (M.easeOut). Trame : pas 9 px, 11 rangées, points de 0,4 à 4 px de rayon, rangées en quinconce.
MotionLib.register('bandes-halftone', ({ span, vie }) => ({
  cat: 'Fonds animés', name: 'Bandes halftone', duree: 6,
  use: 'Fond de plan, texture graphique, transition douce entre deux titres',
  desc: 'Bandes de trame (pas 9 px, 11 rangées, points de 0,4 à 4 px de rayon en quinconce) qui traversent le cadre en 3 s chacune, réparties à intervalles égaux ; inclinaison réglable ; entrée et sortie M.dur.',
  params: { bandes: 2, traversee: 3, couleur: 'accent-light', angle: 0, pas: 9 },
  html: (p, esc) => {
    const n = 11, P = Math.max(4, +p.pas || 9);
    const rows = Array.from({ length: n }, (_, k) => `<b style="--r:${(.4 + (P * .45 - .4) * Math.sin(Math.PI * (k + .5) / n)).toFixed(2)}px"></b>`).join('');
    return `<div class="fd"><div class="fd-ht" style="position:absolute;--p:${P}px;--tc:var(--${esc(p.couleur)})">${`<i>${rows}</i>`.repeat(Math.max(1, Math.min(6, Math.round(+p.bandes))))}</div></div>`;
  },
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.fd-ht'), bands = [...box.children], D = span(r, tl, 6), tr = Math.max(.5, +p.traversee || 3);
    gsap.set(box, { rotation: +p.angle || 0 });
    const Hb = box.clientHeight || 340, hb = bands[0].offsetHeight || 99;
    vie(tl, D, (t, e) => {
      bands.forEach((b, i) => gsap.set(b, { y: (((t / tr + i / bands.length) % 1) * (Hb + hb)) - hb }));
      box.style.opacity = e;
    }, { M, fin: 0 });
  },
}));
