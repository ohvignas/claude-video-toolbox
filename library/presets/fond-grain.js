// Fond grain : fond du style avec un grain de pellicule monochrome (bruit gris centré sur 50 %, en lumière douce : moyenne neutre,
// le noir du style reste noir), une lumière douce et une vignette.
// Entrée : le grain et la lumière montent (M.dur, M.easeIn). Vie : nouveau tirage du grain 12 fois par seconde
// (cadence pellicule, graines 1 à 24, déterministe) ; lumière douce qui dérive de 6 % du cadre (période 13 s).
// Sortie : le grain retombe à 50 % (M.easeOut). Grain fin : ~2 px à l'image 1080p (fréquence 2,2 sur la scène 480×270).
MotionLib.register('fond-grain', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond grain', duree: 8,
  use: 'Rendu ciné / papier, casser l\'aplat numérique',
  desc: 'Fond du style avec un grain de film monochrome en lumière douce (bruit fractal centré, ~2 px en 1080p, moyenne neutre : le noir reste noir) retiré 12 fois par seconde, lumière douce qui dérive de 6 % du cadre et vignette ; entrée M.dur, sortie à 50 %.',
  params: { force: .7, cadence: 12 },   // force = opacité du calque de grain en lumière douce (0 à 1)
  html: p => `<div class="fd"><i class="fd-lum"></i><svg class="fd-grain" style="position:absolute;opacity:0;mix-blend-mode:soft-light">
    <filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="1"/>
    <feColorMatrix type="matrix" values=".83 .83 .83 0 -.75 .83 .83 .83 0 -.75 .83 .83 .83 0 -.75 0 0 0 0 1"/></filter>
    <rect width="100%" height="100%"/></svg><i class="vg"></i></div>`,
  build(r, tl, _T, p, M) {
    // Identifiant de filtre propre à ce montage (plusieurs fonds grain sur une page : galerie)
    const id = 'fdg' + (MotionLib._grain = (MotionLib._grain || 0) + 1);
    r.querySelector('filter').id = id; r.querySelector('rect').setAttribute('filter', `url(#${id})`);
    const tb = r.querySelector('feTurbulence'), svg = r.querySelector('svg'), lum = r.querySelector('.fd-lum');
    const D = span(r, tl, 8), W = r.clientWidth || 480, H = r.clientHeight || 270, F = Math.max(0, Math.min(1, +p.force)), c = Math.max(1, +p.cadence || 12);
    if (fondClair()) r.querySelector('.vg').style.boxShadow = 'inset 0 0 140px 30px rgba(0,0,0,.12)';
    let last = -1;
    vie(tl, D, (t, e) => {
      const s = 1 + Math.floor(t * c) % 24;
      if (s !== last) { tb.setAttribute('seed', s); last = s; }
      svg.style.opacity = F * e;
      gsap.set(lum, { x: W * (-.05 + .06 * Math.sin(2 * Math.PI * t / 13)), y: -H * .25, opacity: .3 + .7 * e });
    }, { M, fin: .5 });
  },
}));
