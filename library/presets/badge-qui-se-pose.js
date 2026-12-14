// Badge qui se pose : une pastille d'étiquette tombe sur le titre avec un rebond, un éclat la traverse, puis elle flotte légèrement.
// Entrée : le titre monte de 0,5 em en sortant du flou (M.dur × 1,1, M.easeIn) ; la pastille tombe de 4,5 hauteurs en tournant de -14° à -3° (0,75 s, rebond back.out(2.2)),
// un anneau part de son bord à l'impact et un éclat blanc la traverse (0,7 s, M.easeIn).
// Vie : flottement ±1,6 px et ±2° (périodes 3 s et 4,8 s), jamais d'arrêt. Sortie : la pastille repart vers le haut, le titre s'efface (0,4 s, M.easeOut).
MotionLib.register('badge-qui-se-pose', ({ span, vie, fr, icon, esc }) => ({
  cat: 'Interface', name: 'Badge qui se pose', duree: 3,
  use: 'Étiquette au-dessus d\'un titre (NOUVEAU, TUTO, EN DIRECT, PARTIE 2)',
  desc: 'Pastille d\'accent (icône + 3,2 cqmax de texte, ≥ --texte-min) qui tombe de 4,5 hauteurs avec rebond (0,75 s, back.out(2.2)), tourne de -14° à -3° et rayonne un anneau à l\'impact (0,6 s) ; éclat blanc qui la traverse (0,7 s) ; titre de 7 cqmax (≥ --titre-min) qui sort du flou 8 px ; flottement ±1,6 px / ±2° ; sortie vers le haut en 0,4 s (M.easeOut).',
  params: { badge: 'NOUVEAU', titre: 'Montage *automatique*', icone: 'sparkles' },
  signature: { ease: 'back.out(2.2)', raison: 'La pastille se pose comme un objet qui rebondit sur le titre : un dépassement net, puis elle s\'immobilise.' },
  html: p => `<div class="ui"><div class="bp-col"><div class="bp-fl"><div class="ui-btn bp-badge"><span class="bp-ic">${icon(p.icone)}</span><span>${esc(p.badge)}</span><i class="ui-shine bp-sh"></i></div><i class="ui-ring bp-ring"></i></div><div class="tx-t bp-t" style="--fs:7cqmax;--fw:12cqw">${fr.rich(p.titre, 'tx-a')}</div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 3), fl = q('.bp-fl'), b = q('.bp-badge'), t = q('.bp-t'), ring = q('.bp-ring'), sh = q('.bp-sh');
    const dIn = Math.min(M.dur * 1.1, D / 4), dOut = Math.min(.4, D / 5), land = .25 + .5;
    tl.fromTo(t, { opacity: 0, y: '.5em', filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .15)
      .fromTo(b, { yPercent: -450, rotation: -14, opacity: 0 }, { yPercent: 0, rotation: -3, opacity: 1, duration: .75, ease: 'back.out(2.2)' }, .25)
      .fromTo(ring, { scale: 1, opacity: 0 }, { keyframes: [{ opacity: .8, duration: .05 }, { opacity: 0, scale: 1.5, duration: .55, ease: M.easeIn }] }, land - .1)
      .fromTo(sh, { xPercent: -150 }, { xPercent: 420, duration: .7, ease: M.easeIn }, land)
      .to(b, { yPercent: -160, rotation: 6, opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut)
      .to(t, { y: '-.3em', opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(fl, { y: Math.sin(s * 2.1) * 1.6 * e, rotation: Math.sin(s * 1.3 + 1) * 2 * e }), { M });
  },
}));
