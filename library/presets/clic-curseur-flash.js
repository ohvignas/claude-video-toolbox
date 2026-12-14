// Clic curseur + flash : le curseur arrive en courbe sur un bouton, clique, le bouton s'illumine, des ondes et des étincelles partent, le libellé passe à « validé ».
// Entrée : le bouton sort du flou (échelle 0,85 → 1, M.dur, M.easeIn) ; le curseur arrive de (+96, +62) px en suivant une courbe (0,9 s, M.easeIn).
// Vie : le bouton respire (±0,8 %, période 3,2 s) ; clic : curseur ×0,82 et bouton ×0,94 + luminosité ×1,5 (0,065 s, aller-retour), deux ondes (0,7 s), 10 étincelles (0,55 s),
// halo qui éclate ; le libellé glisse vers la coche. Sortie : le bouton se réduit ×0,96 en s'effaçant, le curseur s'éloigne (0,4 s, M.easeOut).
MotionLib.register('clic-curseur-flash', ({ span, vie, esc, icon, CURSOR }) => ({
  cat: 'Interface', name: 'Clic curseur + flash', duree: 3.5,
  use: 'Appel à l\'action, démonstration d\'un bouton (S\'abonner, Essayer, Acheter)',
  desc: 'Bouton de 26 cqmax (texte 4 cqmax, ≥ --texte-min) ; curseur de 5 u qui arrive en courbe de Bézier (0,9 s, M.easeIn) ; clic 0,13 s (curseur ×0,82, bouton ×0,94, luminosité ×1,5) ; 2 ondes décalées de 0,12 s (×1 → ×1,9), 10 étincelles (rayon 40 → 100 px, réf. 480×270), halo qui éclate ; libellé qui glisse vers « valide » avec coche ; respiration ±0,8 % ; sortie 0,4 s (M.easeOut).',
  params: { bouton: 'S\'abonner', valide: 'Abonné' },
  html: p => `<div class="ui"><div class="cf-st"><i class="ui-halo cf-halo"></i>${Array.from({ length: 10 }, () => '<i class="cf-sp"></i>').join('')}
    <div class="cf-bw"><span class="ui-btn cf-btn"><span class="cf-t1">${esc(p.bouton)}</span><span class="cf-t2">${icon('check')}${esc(p.valide)}</span></span><i class="ui-ring cf-r1"></i><i class="ui-ring cf-r2"></i><div class="cf-cur">${CURSOR}</div></div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 3.5), bw = q('.cf-bw'), btn = q('.cf-btn'), cur = q('.cf-cur'), halo = q('.cf-halo'), sp = r.querySelectorAll('.cf-sp');
    const dIn = Math.min(M.dur, D / 4), dOut = Math.min(.4, D / 6), tGo = .35, tTravel = Math.min(.9, D * .26), tClick = tGo + tTravel + .12, o = { k: 0 };
    const S = [96, 62], C = [30, 80], pos = k => [(1 - k) * (1 - k) * S[0] + 2 * (1 - k) * k * C[0], (1 - k) * (1 - k) * S[1] + 2 * (1 - k) * k * C[1]];   // Bézier quadratique vers (0, 0)
    gsap.set(cur, { opacity: 0 });
    tl.fromTo(bw, { scale: .85, opacity: 0, filter: 'blur(8px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(halo, { opacity: 0 }, { opacity: .55, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(cur, { opacity: 0 }, { opacity: 1, duration: .2, ease: M.easeIn }, tGo)
      .fromTo(o, { k: 0 }, { k: 1, duration: tTravel, ease: M.easeIn, onUpdate: () => { const [x, y] = pos(o.k); gsap.set(cur, { x, y }); } }, tGo)
      .to(cur, { scale: .82, duration: .065, ease: M.easeOut }, tClick).to(cur, { scale: 1, duration: .065, ease: M.easeIn }, tClick + .065)
      .to(btn, { scale: .94, filter: 'brightness(1.5)', duration: .065, ease: M.easeOut }, tClick).to(btn, { scale: 1, filter: 'brightness(1)', duration: .3, ease: M.easeIn }, tClick + .065)
      .fromTo(q('.cf-r1'), { scale: .9, opacity: .9 }, { scale: 1.9, opacity: 0, duration: .7, ease: M.easeIn, immediateRender: false }, tClick)
      .fromTo(q('.cf-r2'), { scale: .9, opacity: .7 }, { scale: 1.9, opacity: 0, duration: .7, ease: M.easeIn, immediateRender: false }, tClick + .12)
      .fromTo(sp, { x: (i) => Math.cos(i * .628) * 40, y: (i) => Math.sin(i * .628) * 40 * .6, rotation: (i) => i * 36 + 90, opacity: 1, scale: 1 },
        { x: (i) => Math.cos(i * .628) * 100, y: (i) => Math.sin(i * .628) * 100 * .6, opacity: 0, scale: .4, duration: .55, ease: M.easeIn, immediateRender: false }, tClick)
      .fromTo(halo, { scale: 1 }, { scale: 1.5, duration: .5, ease: M.easeIn }, tClick)
      .to(halo, { opacity: .9, duration: .06, ease: 'none' }, tClick).to(halo, { opacity: .55, duration: .5, ease: M.easeOut }, tClick + .06)
      .fromTo(q('.cf-t1'), { yPercent: 0, opacity: 1 }, { yPercent: -130, opacity: 0, duration: .3, ease: M.easeOut }, tClick + .05)
      .fromTo(q('.cf-t2'), { yPercent: 130, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: M.easeIn }, tClick + .12)
      .to(cur, { x: 34, y: 42, opacity: 0, duration: .45, ease: M.easeOut }, tClick + .5)
      .to(bw, { scale: .96, opacity: 0, filter: 'blur(6px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(halo, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.cf-st'), { scale: 1 + Math.sin(s * 1.96) * .008 * e }), { M });
  },
}));
