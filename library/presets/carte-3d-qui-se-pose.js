// Carte 3D qui se pose : une carte de tableau de bord en verre arrive inclinée, se redresse en perspective puis flotte.
// Entrée : rotateX 48° → 12°, rotateZ -10° → -2°, échelle 0,8 → 1, flou 8 → 0 px (M.dur × 2, M.easeIn).
// Vie : dérive en perspective (rotateX 12° → 6°, ±4° de lacet, ±1,4 px en hauteur), compteur qui monte, barres qui poussent une à une, reflet qui traverse.
// Sortie : la carte grossit ×1,06 en s'effaçant dans le flou (0,45 s, M.easeOut).
MotionLib.register('carte-3d-qui-se-pose', ({ span, vie, esc, icon }) => ({
  cat: 'Interface', name: 'Carte 3D qui se pose', duree: 4,
  use: 'Montrer une appli, un écran, un tableau de bord en perspective',
  desc: 'Carte de verre (54 cqmax de large au plus, 88 % du cadre) en perspective 95 u : entrée rotateX 48° → 12° et rotateZ -10° → -2° (M.dur × 2, M.easeIn), puis dérive jusqu\'à 6° ; compteur de « valeur » (chiffres tabulaires, séparateur français), 8 barres qui poussent (0,05 s d\'écart), pastille d\'évolution verte ; reflet qui traverse (1 s) ; sortie ×1,06 + flou (0,45 s, M.easeOut).',
  params: { titre: 'Tableau de bord', valeur: 12480, unite: 'vues', evolution: '+18 %' },
  html: (p) => `<div class="ui"><div class="c3-persp"><div class="c3-fl"><div class="ui-g c3-card">
    <div class="c3-h"><span class="c3-ic">${icon('sparkles')}</span><span class="ui-ti c3-t">${esc(p.titre)}</span></div>
    <div class="c3-k"><b class="ui-ti ui-num c3-v">0</b><span class="c3-u">${esc(p.unite)}</span><span class="c3-d">${esc(p.evolution)}</span></div>
    <div class="c3-bars">${[.34, .5, .42, .62, .55, .78, .7, .95].map((h, i) => `<i style="height:${h * 100}%"${i === 7 ? ' class="on"' : ''}></i>`).join('')}</div>
    <div class="c3-l"></div><div class="c3-l s"></div>
    <i class="ui-sheen c3-sh"></i></div></div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), card = q('.c3-card'), fl = q('.c3-fl'), v = q('.c3-v'), bars = r.querySelectorAll('.c3-bars i');
    const dIn = Math.min(M.dur * 2, D / 3), dOut = Math.min(.45, D / 6), o = { v: 0 }, N = +p.valeur || 0;
    const nf = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    v.textContent = '0';
    tl.fromTo(card, { opacity: 0, filter: 'blur(8px)', rotationX: 48, rotationZ: -10, scale: .8 }, { opacity: 1, filter: 'blur(0px)', rotationX: 12, rotationZ: -2, scale: 1, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: M.dur, ease: M.easeIn, stagger: .05, transformOrigin: '50% 100%' }, dIn * .45)
      .fromTo(o, { v: 0 }, { v: N, duration: Math.min(1.4, D * .4), ease: M.easeIn, onUpdate: () => { v.textContent = nf(o.v); } }, dIn * .45)
      .fromTo(q('.c3-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, dIn)
      .to(card, { scale: 1.06, opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(fl, { rotationX: -6 * Math.min(1, s / D) * e, rotationY: Math.sin(s * 1.1) * 4 * e, y: Math.sin(s * 1.6) * 1.4 * e }), { M });
  },
}));
