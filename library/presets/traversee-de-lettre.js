// Traversée de lettre : la caméra plonge dans la dernière lettre d'un mot géant jusqu'à la traverser ; le plan suivant sort du flou de l'autre côté.
// Entrée : le mot sort du flou (14 → 0 px, ×0,92 → 1, M.dur, M.easeIn). Vie : push-in de 1,2 %/s (≤ 5 %).
// Transition : zoom ×14 centré sur la dernière lettre (power3.in, 0,75 s) avec un flou qui monte à 12 px ; le mot se dissout dans les 0,14 dernières secondes ;
// le plan B sort du flou (×1,4 → 1, flou 18 → 0 px, M.easeIn). Sortie : le plan B se floute (12 px) et recule à ×0,96 (M.easeOut).
MotionLib.register('traversee-de-lettre', ({ span, vie, esc, fr }) => ({
  cat: 'Transitions', name: 'Traversée de lettre', duree: 4,
  use: 'Changement de chapitre, entrée dans une nouvelle partie, « on passe à la suite »',
  desc: 'Mot géant de 24 % du grand côté (réf. 480×270, une seule ligne, ≥ --titre-min) en couleur d\'accent ; zoom ×14 centré sur sa dernière lettre (power3.in, 0,75 s, flou jusqu\'à 12 px) qui traverse la lettre, puis le plan B (texte de 38 px) sort du flou de 18 px (×1,4 → 1, M.easeIn) ; push-in 1,2 %/s ; sortie : flou 12 px, ×0,96 (M.easeOut).',
  params: { mot: 'GO', suite: 'Chapitre *2*', zoom: .75 },
  signature: { ease: 'power3.in', raison: 'Plonger dans une lettre accélère : le zoom doit partir lentement et finir à pleine vitesse, comme une chute.' },
  html: p => `<div class="xt"><div class="xt-p xa"><div class="tx-t xt-big" style="--fs:24cqmax;--fw:${(88 / (.78 * Math.max(2, String(p.mot).length))).toFixed(1)}cqw;white-space:nowrap">${esc(p.mot)}</div></div>
    <div class="xt-p xb"><div class="tx-t">${fr.rich(p.suite, 'tx-a')}</div></div></div>`,
  build(r, tl, _T, p, M) {
    const A = r.querySelector('.xa'), B = r.querySelector('.xb'), ta = A.firstElementChild, tb = B.firstElementChild;
    const chars = SplitText.create(ta, { type: 'chars' }).chars, last = chars[chars.length - 1];
    const D = span(r, tl, 4), dz = Math.min(Math.max(.4, +p.zoom || .75), D * .3), dIn = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .8, D / 4);
    const tz = D * .38, tc = tz + dz;
    tl.fromTo(ta, { opacity: 0, filter: 'blur(14px)', scale: .92 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dIn, ease: M.easeIn }, 0)
      // L'origine du zoom (centre de la dernière lettre) est mesurée au premier rendu de la transition, une fois la police chargée
      .to(ta, { scale: 14, filter: 'blur(12px)', duration: dz, ease: 'power3.in',
        transformOrigin: () => `${last.offsetLeft + last.offsetWidth / 2}px ${last.offsetTop + last.offsetHeight / 2}px` }, tz)
      .to(ta, { opacity: 0, duration: .14, ease: M.easeOut }, tc - .14)
      .fromTo(tb, { opacity: 0, filter: 'blur(18px)', scale: 1.4 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: Math.min(M.dur * 1.3, D / 3), ease: M.easeIn }, tc - .1)
      .to(tb, { opacity: 0, filter: 'blur(12px)', scale: .96, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, t => {
      gsap.set(A, { scale: 1 + Math.min(.05, .012 * Math.min(t, tz)) });
      gsap.set(B, { scale: 1 + Math.min(.05, .012 * Math.max(0, t - tc)) });
    }, { M });
  },
}));
