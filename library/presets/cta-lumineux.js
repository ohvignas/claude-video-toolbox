// Appel à l'action lumineux : une phrase, un bouton qu'un curseur clique, une adresse qui se tape.
// Entrée : la phrase sort du flou mot par mot (14 → 0 px, ×1,1 → 1, M.dur, M.easeIn, décalage M.stagger + 0,01 s) sur une nappe d'accent qui se déploie ;
// le bouton arrive (×0,7 → 1, monte de 14 px, M.easeIn) avec un reflet (power1.inOut, 0,8 s) ; le curseur entre en diagonale puis clique à l'instant « quand »
// (enfoncement ×0,93 en 0,09 s, retour M.easeIn) : halo du bouton, deux ondes (×1 → 1,9, M.easeIn), le curseur repart ; l'adresse se tape à 0,05 s par lettre.
// Vie : le halo du bouton respire (période 2 s), un reflet repasse toutes les 2,4 s, push-in de 1,2 %/s (≤ 5 %). Sortie : flou de 10 px, remontée de 8 px (M.easeOut).
MotionLib.register('cta-lumineux', ({ span, vie, fr, esc, CURSOR }) => ({
  cat: 'Appels à l\'action', name: 'Appel à l\'action lumineux', duree: 4.6,
  use: 'Conclusion d\'une vidéo : une phrase, un bouton cliqué, une adresse',
  desc: 'Phrase de 33 px (réf. 480×270, ≥ --titre-min, deux lignes au plus, centrée) mot par mot (flou 14 → 0 px, ×1,1 → 1) sur une nappe d\'accent ; bouton aux couleurs du style (17 px, ≥ --texte-min) avec reflet ; curseur (18 px) qui entre en diagonale et clique à « quand » s (×0,93 en 0,09 s) ; halo + deux ondes (×1 → 1,9) ; adresse tapée à 0,05 s/lettre ; vie : halo qui respire (2 s), reflet toutes les 2,4 s, push-in 1,2 %/s ; sortie floue 10 px (M.easeOut).',
  params: { texte: 'Votre idée mérite / une *vidéo*.', bouton: 'Commencer', url: 'exemple.fr', quand: 2 },
  signature: { ease: 'power1.inOut', raison: 'Le reflet glisse sur le bouton comme sur une surface laquée : doux au départ et à l\'arrivée.' },
  html: (p, esc) => `<div class="tx kc"><i class="kc-nappe"></i><div class="kc-col"><div class="tx-t">${fr.rich(p.texte, 'tx-a')}</div>
    <div class="kc-bw"><div class="kc-btn"><span>${esc(p.bouton)}</span><i class="kc-sh"></i></div><i class="kc-ring"></i><i class="kc-ring"></i><div class="kc-cur">${CURSOR}</div></div>
    <div class="kc-url"><span class="kc-ty"></span><span class="kc-rest">${esc(p.url)}</span></div></div></div>`,
  build(r, tl, _T, p, M) {
    const q = s => r.querySelector(s), root = q('.kc'), btn = q('.kc-btn'), sh = q('.kc-sh'), cur = q('.kc-cur'), rings = r.querySelectorAll('.kc-ring'), nappe = q('.kc-nappe');
    const ty = q('.kc-ty'), rest = q('.kc-rest'), U = String(p.url), o = { n: 0 };
    const D = span(r, tl, 4.6), B = Math.min(Math.max(1.2, +p.quand || 2), D - 1.9), dIn = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .8, D / 4);
    const words = SplitText.create(q('.tx-t'), { type: 'words' }).words, W = r.clientWidth || 480, H = r.clientHeight || 270;
    const st = Math.min(M.stagger + .01, D * .15 / Math.max(1, words.length));
    gsap.set(cur, { x: W * .16, y: H * .13, opacity: 0 });
    tl.fromTo(words, { opacity: 0, filter: 'blur(14px)', scale: 1.1 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dIn, ease: M.easeIn, stagger: st }, 0)
      .fromTo(nappe, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: dIn * 1.6, ease: M.easeIn }, dIn * .2)
      .fromTo(btn, { opacity: 0, scale: .7, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: dIn, ease: M.easeIn }, B - .85)
      .fromTo(sh, { backgroundPosition: '130% 0' }, { backgroundPosition: '-30% 0', duration: .8, ease: 'power1.inOut' }, B - .45)
      .to(cur, { x: 0, y: 0, opacity: 1, duration: .5, ease: M.easeIn }, B - .45)
      .to([btn, cur], { scale: .93, duration: .09, ease: M.easeOut }, B)
      .to([btn, cur], { scale: 1, duration: .3, ease: M.easeIn }, B + .09)
      .fromTo(rings, { scale: 1, opacity: .9 }, { scale: 1.9, opacity: 0, duration: .8, ease: M.easeIn, stagger: .18, immediateRender: false }, B + .05)
      .to(cur, { x: W * .08, y: H * .06, opacity: 0, duration: .4, ease: M.easeOut }, B + .5)
      .fromTo(o, { n: 0 }, { n: U.length, duration: U.length * .05, ease: 'none', onUpdate: () => { const k = Math.round(o.n); ty.textContent = U.slice(0, k); rest.textContent = U.slice(k); } }, B + .6)
      .to(q('.kc-col'), { opacity: 0, filter: 'blur(10px)', y: -8, duration: dOut, ease: M.easeOut }, D - dOut)
      .to(nappe, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    // Après le clic : halo du bouton qui respire, reflet qui repasse toutes les 2,4 s, push-in lent
    vie(tl, D, (t, e) => {
      gsap.set(root, { scale: 1 + Math.min(.05, .012 * t) });
      const k = Math.max(0, Math.min(1, (t - B - .1) / .3)) * e, hz = (10 + 6 * Math.sin(2 * Math.PI * t / 2)) * k;
      btn.style.boxShadow = k ? `var(--btn-shadow), 0 0 ${hz.toFixed(2)}px var(--glow)` : '';
      const ph = (t - (B + 1.3)) / 2.4, n = Math.floor(ph);
      const f = ph - n;
      if (ph >= 0 && t < D - dOut && f < .33) sh.style.backgroundPosition = `${(130 - 160 * (f / .33)).toFixed(1)}% 0`;
    }, { M });
  },
}));
