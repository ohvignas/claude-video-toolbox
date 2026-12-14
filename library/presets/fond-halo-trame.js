// Fond halo + trame : halo d'accent flou en bas du cadre et trame de points.
// Entrée : le halo monte du bas (20 % de sa hauteur) et la trame apparaît (M.dur, M.easeIn).
// Vie : le halo respire (échelle 1 → 1,1, opacité 75 → 100 %, période 6 s) et glisse de ±4 % du cadre ;
// la trame dérive vers le bas de 4 px/s, en boucle sur son pas de 8 px (derive = false : trame immobile).
// Sortie : le halo redescend à 40 % (M.easeOut). Force du halo = --halo-strength, points = --dot.
MotionLib.register('fond-halo-trame', ({ span, vie }) => ({
  cat: 'Fonds', name: 'Fond halo + trame', duree: 8,
  use: 'Style néon : halo accent en bas et trame de points',
  desc: 'Halo accent flou en bas du cadre qui monte (M.dur), respire (×1,1, période 6 s) et glisse de ±4 % ; trame de points qui dérive de 4 px/s vers le bas ; sortie à 40 %. Force du halo = --halo-strength, points = --dot.',
  params: { derive: true },
  html: '<div class="fd"><i class="fd-halo"></i><i class="fd-dots"></i></div>',
  build(r, tl, _T, p, M) {
    const halo = r.querySelector('.fd-halo'), dots = r.querySelector('.fd-dots'), D = span(r, tl, 8), W = r.clientWidth || 480;
    halo.style.transform = 'none'; gsap.set(halo, { xPercent: -50 });   // centrage de .fd-halo repris par GSAP (sinon compté deux fois)
    vie(tl, D, (t, e) => {
      const b = .5 - .5 * Math.cos(2 * Math.PI * t / 6);
      gsap.set(halo, { yPercent: 20 * (1 - e), x: W * .04 * Math.sin(2 * Math.PI * t / 11), scale: 1 + .1 * b, opacity: e * (.75 + .25 * b) });
      gsap.set(dots, { y: p.derive ? 4 * t % 8 : 0, opacity: .5 * (.3 + .7 * e) });
    }, { M, fin: .4 });
  },
}));
