// Rack focus A → B : la mise au point passe du plan A au plan B, comme un objectif qui change de distance.
// Entrée : le plan A sort du flou (12 → 0 px, M.dur, M.easeIn) avec une règle de mise au point (repère à 22 %). Vie : push-in de 1,2 %/s sur chaque plan ;
// le repère de la règle « cherche » (±1,2 %, périodes de 1,7 s) une fois le point fait.
// Transition (milieu du clip, « transition » s) : A se défocalise (flou 0 → 22 px, ×1,12, M.easeOut) pendant que des bokehs d'accent gonflent puis se résorbent (M.easeIn) ;
// B fait le point (flou 24 → 0 px, ×1,16 → 1, M.easeIn) ; le repère glisse de 22 % à 78 % (M.easeIn). Sortie : le plan B se floute (14 px, M.easeOut) et la règle s'efface.
MotionLib.register('rack-focus-a-b', ({ span, vie, fr, fondClair }) => ({
  cat: 'Transitions', name: 'Rack focus A → B', duree: 4,
  use: 'Avant / après, du problème à la solution, passage d\'un sujet au suivant en douceur',
  desc: 'Plan A (texte de 38 px, réf. 480×270, ≥ --titre-min) qui se défocalise (flou 22 px, ×1,12, M.easeOut, 0,7 s) pendant que le plan B fait le point (flou 24 → 0 px, ×1,16 → 1, M.easeIn) ; six bokehs d\'accent (6 à 16 % du grand côté) qui gonflent et se résorbent ; règle graduée en bas (34 % du grand côté) dont le repère glisse de 22 à 78 % puis cherche ±1,2 % ; push-in 1,2 %/s ; sortie floue 14 px.',
  params: { avant: 'Le *problème*', apres: 'La *solution*', transition: .7 },
  html: p => {
    const bk = [[18, 28, 14, 'accent-light'], [78, 22, 10, 'accent-2'], [66, 74, 16, 'accent'], [28, 70, 9, 'accent-2'], [88, 58, 7, 'accent-light'], [44, 18, 6, 'text']]
      .map(([x, y, s, c]) => `<i style="--x:${x}%;--y:${y}%;--s:${s}cqmax;--c:var(--${c})"></i>`).join('');
    return `<div class="xt"><div class="xt-bk">${bk}</div><div class="xt-p xa"><div class="tx-t">${fr.rich(p.avant, 'tx-a')}</div></div>
      <div class="xt-p xb"><div class="tx-t">${fr.rich(p.apres, 'tx-a')}</div></div><div class="xt-rule"><i class="xt-pin"></i></div></div>`;
  },
  build(r, tl, _T, p, M) {
    const root = r.querySelector('.xt'), A = r.querySelector('.xa'), B = r.querySelector('.xb'), ta = A.firstElementChild, tb = B.firstElementChild;
    const bk = r.querySelectorAll('.xt-bk i'), rule = r.querySelector('.xt-rule'), pin = r.querySelector('.xt-pin');
    const D = span(r, tl, 4), dt = Math.min(Math.max(.3, +p.transition || .7), D * .35), tc = D * .45, dIn = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .8, D / 4);
    if (fondClair()) root.classList.add('xt-clair');
    tl.fromTo(ta, { opacity: 0, filter: 'blur(12px)' }, { opacity: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(rule, { opacity: 0 }, { opacity: 1, duration: dIn, ease: M.easeIn }, dIn * .3)
      .to(ta, { opacity: 0, filter: 'blur(22px)', scale: 1.12, duration: dt, ease: M.easeOut }, tc - dt * .4)
      .fromTo(tb, { opacity: 0, filter: 'blur(24px)', scale: 1.16 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dt * 1.15, ease: M.easeIn }, tc - dt * .1)
      .to(pin, { left: '78%', duration: dt * 1.2, ease: M.easeIn }, tc - dt * .4)
      .fromTo(bk, { opacity: 0, scale: .4 }, { opacity: .8, scale: 1.15, duration: dt * .7, ease: M.easeIn, stagger: .05 }, tc - dt * .5)
      .to(bk, { opacity: 0, scale: .25, duration: dt * .8, ease: M.easeOut, stagger: .05 }, tc + dt * .3)
      .to(tb, { opacity: 0, filter: 'blur(14px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(rule, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, t => {
      gsap.set(A, { scale: 1 + Math.min(.05, .012 * t) });
      gsap.set(B, { scale: 1 + Math.min(.05, .012 * Math.max(0, t - tc)) });
      if (t > tc + dt) pin.style.marginLeft = ((Math.sin(2 * Math.PI * t / 1.7) + .6 * Math.sin(2 * Math.PI * t / .9)) * .45 - .65).toFixed(3) + 'cqmax';   // le repère « cherche » le point
    }, { M });
  },
}));
