// Inondation de couleur : un disque d'accent grandit depuis un point du cadre jusqu'à tout recouvrir, le plan B s'écrit dessus, puis le disque se retire.
// Entrée : le plan A sort du flou (10 → 0 px, monte de 10 px, M.dur, M.easeIn). Vie : push-in de 1,2 %/s sur chaque plan (≤ 5 %).
// Transition : deux disques concentriques (le clair devant, l'accent et son dégradé derrière, 0,09 s d'écart) grandissent de 0 à 300 % du grand côté
// (« transition » s, expo.inOut) ; le plan A disparaît sous eux ; le plan B (blanc, mot clé en pastille blanche) monte de 24 px en sortant du flou.
// Sortie : le plan B s'efface (M.easeOut) pendant que les disques se retirent vers leur point d'origine (expo.inOut, le disque clair en dernier).
MotionLib.register('inondation-de-couleur', ({ span, vie, fr }) => ({
  cat: 'Transitions', name: 'Inondation de couleur', duree: 4.2,
  use: 'Passer en plein écran de couleur : bascule vers un plan de marque, un chiffre, une annonce',
  desc: 'Plan A (texte de 38 px, réf. 480×270, ≥ --titre-min) ; disque clair + disque d\'accent (dégradé violet → accent) qui partent du point (ox %, oy %) du cadre et grandissent de 0 à 300 % du grand côté en 0,9 s (expo.inOut, 0,09 s d\'écart) ; plan B en blanc sur la couleur (monte de 24 px, flou 10 → 0 px, M.easeIn) ; sortie : B s\'efface (M.easeOut) et les disques se retirent en 0,9 s.',
  params: { avant: 'Un plan *classique*', apres: 'Plein *écran*', ox: 20, oy: 85, transition: .9 },
  signature: { ease: 'expo.inOut', raison: 'Un aplat qui envahit l\'écran démarre doucement, fonce, puis se pose : l\'entrée et la sortie doivent être symétriques.' },
  html: p => `<div class="xt" style="--ox:${+p.ox}%;--oy:${+p.oy}%"><div class="xt-p xa"><div class="tx-t">${fr.rich(p.avant, 'tx-a')}</div></div>
    <i class="xt-flood xt-f1" data-layout-allow-occlusion data-layout-allow-overflow></i><i class="xt-flood xt-f2" data-layout-allow-occlusion data-layout-allow-overflow></i>
    <div class="xt-p xb"><div class="tx-t xt-w">${fr.rich(p.apres, 'xt-hl')}</div></div></div>`,
  build(r, tl, _T, p, M) {
    const A = r.querySelector('.xa'), B = r.querySelector('.xb'), ta = A.firstElementChild, tb = B.firstElementChild, f1 = r.querySelector('.xt-f1'), f2 = r.querySelector('.xt-f2');
    const D = span(r, tl, 4.2), dt = Math.min(Math.max(.4, +p.transition || .9), D * .3), dIn = Math.min(M.dur, D / 4);
    const tc = D * .4, fs = tc - dt * .45, tOut = D - dt - .2;
    tl.fromTo(ta, { opacity: 0, filter: 'blur(10px)', y: 10 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(f1, { scale: 0 }, { scale: 1, duration: dt, ease: 'expo.inOut' }, fs)
      .fromTo(f2, { scale: 0 }, { scale: 1, duration: dt, ease: 'expo.inOut' }, fs + .09)
      .set(ta, { opacity: 0 }, fs + dt * .75)
      .fromTo(tb, { opacity: 0, y: 24, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: Math.min(M.dur * 1.1, D / 4), ease: M.easeIn }, fs + dt * .8)
      .to(tb, { opacity: 0, y: -10, duration: Math.min(M.dur * .6, .4), ease: M.easeOut }, tOut)
      .to(f2, { scale: 0, duration: dt, ease: 'expo.inOut' }, tOut + .1)
      .to(f1, { scale: 0, duration: dt, ease: 'expo.inOut' }, tOut + .19);
    vie(tl, D, t => {
      gsap.set(A, { scale: 1 + Math.min(.05, .012 * t) });
      gsap.set(B, { scale: 1 + Math.min(.05, .012 * Math.max(0, t - tc)) });
    }, { M });
  },
}));
