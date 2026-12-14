// Flash lumineux : un rayon en biais traverse le plan A, l'écran s'embrase, le plan B apparaît dans la lumière.
// Entrée : le plan A sort du flou (10 → 0 px, monte de 10 px, M.dur, M.easeIn). Vie : push-in de 1,2 %/s sur chaque plan (≤ 5 %, linéaire).
// Transition (au milieu du clip, durée « transition ») : un rayon large et un filet plus fin le traversent (skew −20°, power2.inOut) ;
// la lumière monte puis retombe (M.easeIn, une attaque vive suivie d'une longue traîne) ; à l'apogée le plan A se dissout (flou 6 px, ×1,08)
// et le plan B sort du flou (12 → 0 px, ×1,08 → 1). Sortie : le plan B se floute (10 px) et monte de 8 px (M.easeOut).
// Fond clair : la lumière prend la couleur d'accent (un flash blanc serait invisible), sans fusion additive.
MotionLib.register('flash-lumineux', ({ span, vie, fr, fondClair }) => ({
  cat: 'Transitions', name: 'Flash lumineux', duree: 4,
  use: 'Coupe énergique entre deux plans, passage d\'une idée à la suivante',
  desc: 'Plan A (texte de 38 px, réf. 480×270, ≥ --titre-min) → rayon en biais (skew −20°, 26 % du grand côté + filet de 8 %, power2.inOut, 0,8 s) → bloom plein cadre (attaque M.easeIn, traîne M.easeIn) qui masque la coupe au milieu du clip → plan B qui sort du flou de 12 px (×1,08 → 1, M.easeIn) ; push-in 1,2 %/s sur chaque plan ; sortie : flou 10 px et −8 px (M.easeOut). Clair : lumière d\'accent.',
  params: { avant: 'Avant le *montage*', apres: 'Après le *montage*', transition: .8 },
  signature: { ease: 'power2.inOut', raison: 'Un rayon de lumière accélère puis ralentit en traversant le cadre : il glisse, il ne défile pas.' },
  html: p => `<div class="xt"><div class="xt-p xa"><div class="tx-t">${fr.rich(p.avant, 'tx-a')}</div></div><div class="xt-p xb"><div class="tx-t">${fr.rich(p.apres, 'tx-a')}</div></div>
    <i class="xt-streak"></i><i class="xt-streak s2"></i><i class="xt-bloom"></i></div>`,
  build(r, tl, _T, p, M) {
    const root = r.querySelector('.xt'), A = r.querySelector('.xa'), B = r.querySelector('.xb'), ta = A.firstElementChild, tb = B.firstElementChild;
    const [s1, s2] = r.querySelectorAll('.xt-streak'), bloom = r.querySelector('.xt-bloom');
    const D = span(r, tl, 4), W = r.clientWidth || 480;
    if (fondClair()) root.classList.add('xt-clair');
    const dt = Math.min(Math.max(.3, +p.transition || .8), D * .4), tc = D * .45, dIn = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .8, D / 4);
    gsap.set([s1, s2], { skewX: -20, x: -.4 * W });
    tl.fromTo(ta, { opacity: 0, filter: 'blur(10px)', y: 10 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: dIn, ease: M.easeIn }, 0)
      .to(s1, { x: 1.4 * W, duration: dt, ease: 'power2.inOut' }, tc - dt / 2)
      .to(s2, { x: 1.4 * W, duration: dt, ease: 'power2.inOut' }, tc - dt / 2 + .07)
      .fromTo(bloom, { opacity: 0 }, { opacity: 1, duration: dt * .4, ease: M.easeIn }, tc - dt * .4)
      .to(bloom, { opacity: 0, duration: dt * 1.1, ease: M.easeIn }, tc)
      .to(ta, { opacity: 0, filter: 'blur(6px)', scale: 1.08, duration: dt * .35, ease: M.easeOut }, tc - dt * .1)
      .fromTo(tb, { opacity: 0, filter: 'blur(12px)', scale: 1.08 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: Math.min(M.dur * 1.2, D / 3), ease: M.easeIn }, tc - dt * .05)
      .to(tb, { opacity: 0, filter: 'blur(10px)', y: -8, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, t => {   // push-in de chaque plan (A jusqu'à la coupe, B ensuite)
      gsap.set(A, { scale: 1 + Math.min(.05, .012 * t) });
      gsap.set(B, { scale: 1 + Math.min(.05, .012 * Math.max(0, t - tc)) });
    }, { M });
  },
}));
