// Question + appel à l'action : une carte en verre pose une question, un bouton arrive, un curseur le clique, il passe à l'état validé.
// Entrée : la carte monte de 30 px en sortant du flou (8 → 0 px, ×0,94 → 1, M.dur, M.easeIn) ; la question sort du flou mot par mot ; le bouton arrive (×0,7 → 1, M.easeIn).
// Clic à l'instant « quand » : le curseur entre en diagonale, le bouton s'enfonce (×0,93 en 0,09 s) ; une pastille de couleur de succès s'ouvre en cercle depuis le point de clic
// (0,45 s, M.easeIn) avec une coche qui se trace (0,35 s), deux ondes et huit étincelles (M.easeIn). Vie : la carte flotte de ±1,5 px (période 3,6 s), le bouton validé
// émet un halo de succès qui respire (période 1,8 s), push-in 1,2 %/s. Sortie : la carte monte de 12 px, se floute et s'efface (M.easeOut).
MotionLib.register('question-cta', ({ span, vie, fr, esc, icon, CURSOR }) => ({
  cat: 'Appels à l\'action', name: 'Question + appel à l\'action', duree: 4.4,
  use: 'Fin de short ou de vidéo : poser une question, faire cliquer (s\'abonner, essayer, réserver)',
  desc: 'Durée ≥ 3 s. Carte en verre (88 % de large au plus) ; question de 27 px (réf. 480×270, ≥ --titre-min) mot par mot ; bouton aux couleurs du style (17 px, ≥ --texte-min) ; curseur de 18 px qui clique à « quand » s (×0,93 en 0,09 s) ; pastille de succès qui s\'ouvre en cercle (0,45 s, M.easeIn) avec coche tracée, deux ondes et huit étincelles ; vie : flottement ±1,5 px, halo de succès qui respire (1,8 s), push-in 1,2 %/s ; sortie : M.easeOut.',
  params: { texte: 'Prêt à *monter* tes vidéos ?', bouton: 'S\'abonner', fait: 'Abonné', quand: 1.9 },
  html: (p, esc) => `<div class="tx kq"><div class="glass kq-card"><div class="tx-t kq-q">${fr.rich(p.texte, 'tx-a')}</div>
    <div class="kc-bw"><div class="kc-btn"><span class="kc-l">${esc(p.bouton)}</span><i class="kc-sh"></i><span class="kq-ok">${icon('check')}<span>${esc(p.fait)}</span></span></div>
    <i class="kc-ring"></i><i class="kc-ring"></i>${'<i class="kq-p"></i>'.repeat(8)}<div class="kc-cur">${CURSOR}</div></div></div></div>`,
  build(r, tl, _T, p, M) {
    const q = s => r.querySelector(s), root = q('.kq'), card = q('.kq-card'), btn = q('.kc-btn'), cur = q('.kc-cur'), ok = q('.kq-ok'), rings = r.querySelectorAll('.kc-ring'), ps = r.querySelectorAll('.kq-p');
    const D = span(r, tl, 4.4), dIn = Math.min(M.dur, D / 4), B = Math.max(dIn + .6, Math.min(Math.max(1.2, +p.quand || 1.9), D - 1.8)), dOut = Math.min(M.dur * .8, D / 4);
    const words = SplitText.create(q('.kq-q'), { type: 'words' }).words, W = r.clientWidth || 480, H = r.clientHeight || 270, R = Math.min(W, H) * .2;
    const open = 'circle(150% at 60% 58%)', shut = 'circle(0% at 60% 58%)';
    gsap.set(cur, { x: W * .16, y: H * .13, opacity: 0 });
    tl.fromTo(card, { opacity: 0, y: 30, scale: .94, filter: 'blur(8px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(words, { opacity: 0, filter: 'blur(10px)', y: 8 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: dIn * .8, ease: M.easeIn, stagger: M.stagger }, dIn * .4)
      .fromTo(btn, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: dIn, ease: M.easeIn }, Math.min(dIn * .9, B - .9))
      .to(cur, { x: 0, y: 0, opacity: 1, duration: .5, ease: M.easeIn }, B - .5)
      .to([btn, cur], { scale: .93, duration: .09, ease: M.easeOut }, B)
      .to([btn, cur], { scale: 1, duration: .3, ease: M.easeIn }, B + .09)
      .fromTo(ok, { clipPath: shut }, { clipPath: open, duration: .45, ease: M.easeIn }, B + .08)
      .to(q('.kc-l'), { opacity: 0, duration: .2, ease: M.easeIn }, B + .2)
      .fromTo(ok.querySelectorAll('path'), { drawSVG: '0%' }, { drawSVG: '100%', duration: .35, ease: M.easeIn }, B + .22)
      .fromTo(rings, { scale: 1, opacity: .9 }, { scale: 1.7, opacity: 0, duration: .8, ease: M.easeIn, stagger: .16, immediateRender: false }, B + .08)
      .fromTo(ps, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: i => Math.cos(i * Math.PI / 4 + .2) * R, y: i => Math.sin(i * Math.PI / 4 + .2) * R, scale: .2, opacity: 0, duration: .7, ease: M.easeIn, immediateRender: false }, B + .1)
      .to(cur, { x: W * .08, y: H * .06, opacity: 0, duration: .4, ease: M.easeOut }, B + .5)
      .to(card, { opacity: 0, y: -12, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    gsap.set(ps, { opacity: 0 });
    vie(tl, D, (t, e) => {
      gsap.set(root, { scale: 1 + Math.min(.05, .012 * t) });
      const k = Math.max(0, Math.min(1, (t - B - .4) / .3)) * e;
      btn.style.boxShadow = k ? `var(--btn-shadow), 0 0 ${((10 + 6 * Math.sin(2 * Math.PI * t / 1.8)) * k).toFixed(2)}px var(--success)` : '';
    }, { M });
  },
}));
