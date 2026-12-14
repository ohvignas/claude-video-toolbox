// Barres → pourcentage : des capsules poussent depuis le centre, s'écartent, puis seules les premières restent allumées ; le chiffre monte jusqu'au pourcentage.
// Entrée : les barres poussent du centre vers les bords (0,06 s d'écart, M.easeIn). Vie : les barres au-delà du pourcentage s'éteignent (0,5 s) pendant que le chiffre monte
// de 0 à « valeur » (1,2 s au plus, M.easeIn) ; une vague de lumière parcourt les barres allumées (période 2,4 s). Sortie : le tout s'efface (0,35 s, M.easeOut).
MotionLib.register('barres-pourcentage', ({ span, vie, esc }) => ({
  cat: 'Données', name: 'Barres → pourcentage', duree: 4,
  use: 'Une statistique, une part de marché, un taux (« 7 sur 10 »)',
  desc: 'Rangée de « barres » capsules (34 cqmax au plus de haut, 52 cqmax de large, 84 % du cadre) qui poussent du centre (0,06 s d\'écart, M.easeIn) ; celles au-delà de « valeur » % s\'éteignent à 15 % ; chiffre de 16 cqmax (≥ --titre-min, chiffres tabulaires) qui monte de 0 à « valeur » ; libellé de 3,4 cqmax (≥ --texte-min) ; vague de lumière sur les barres allumées (2,4 s) ; sortie 0,35 s (M.easeOut).',
  params: { valeur: 70, unite: '%', barres: 10, libelle: 'des vues se font sur mobile' },
  html: p => `<div class="ui"><div class="dn-col bp-col2"><div class="dn-bars">${'<i></i>'.repeat(Math.max(2, Math.min(40, Math.round(+p.barres) || 10)))}</div>
    <div class="dn-val"><b class="ui-ti ui-num dn-n">0</b><span class="dn-u tx-a"> ${esc(p.unite)}</span></div><div class="dn-lab">${esc(p.libelle)}</div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), bars = [...r.querySelectorAll('.dn-bars i')], n = bars.length, num = q('.dn-n'), V = Math.max(0, Math.min(100, +p.valeur || 0));
    const lit = Math.round(n * V / 100), dOut = Math.min(.35, D / 6), dIn = Math.min(.6, D / 5), t1 = dIn + n * .06 * .5, o = { v: 0 };
    tl.fromTo(bars, { scaleY: 0, transformOrigin: '50% 50%' }, { scaleY: 1, duration: dIn, ease: M.easeIn, stagger: { each: .06, from: 'center' } }, 0)
      .to(bars.slice(lit), { opacity: .15, duration: .5, ease: M.easeOut }, t1)
      .fromTo(q('.dn-val'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: M.dur, ease: M.easeIn }, t1)
      .fromTo(q('.dn-lab'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: M.dur, ease: M.easeIn }, t1 + .15)
      .fromTo(o, { v: 0 }, { v: V, duration: Math.min(1.2, D * .3), ease: M.easeIn, onUpdate: () => { num.textContent = Math.round(o.v); } }, t1)
      .to(q('.dn-col'), { opacity: 0, y: -4, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => bars.forEach((b, i) => { if (i < lit) b.style.filter = `brightness(${(1 + .4 * Math.max(0, Math.sin(s * 2.6 - i * .5)) * e).toFixed(3)})`; }), { M });
  },
}));
