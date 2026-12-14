// Fond dégradé : dégradé linéaire d'une couleur du style vers le fond, avec un point chaud qui glisse le long de l'axe.
// Entrée : la couleur monte de 0 à « intensite » % (M.dur, M.easeIn). Vie : l'angle tourne de 16° sur le clip
// (linéaire, centré sur « angle ») et un point chaud (accent secondaire à 26 %, 90 % du grand côté) glisse de 30 % du cadre
// le long du dégradé en ondulant. Sortie : la couleur retombe à 50 % (M.easeOut).
MotionLib.register('fond-degrade', ({ span, vie }) => ({
  cat: 'Fonds', name: 'Fond dégradé', duree: 8,
  use: 'Fond sobre avec un peu de profondeur',
  desc: 'Dégradé de la couleur « de » (mêlée au fond à 35 %) vers « vers » (160°), à bord franc (couleur tenue jusqu\'à 30 %, fond atteint à 55 %), qui tourne de 16° sur le clip ; point chaud accent secondaire qui glisse de 30 % du cadre ; entrée M.dur, sortie à 50 %.',
  params: { de: 'accent', vers: 'bg', angle: 160, intensite: 35, chaud: 'accent-2' },
  html: (p, esc) => `<div class="fd"><i class="fd-dg"></i><i class="fd-dgs" style="--tc:var(--${esc(p.chaud)})"></i></div>`,
  build(r, tl, _T, p, M) {
    const lin = r.querySelector('.fd-dg'), hot = r.querySelector('.fd-dgs'), D = span(r, tl, 8);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, de = String(p.de).replace(/[^\w-]/g, ''), vers = String(p.vers).replace(/[^\w-]/g, '');
    vie(tl, D, (t, e) => {
      const a = +p.angle - 8 + 16 * t / D, rad = (a - 90) * Math.PI / 180, u = .2 + .3 * t / D;
      // Bord franc : la couleur tient jusqu'à 30 % de l'axe puis rejoint le fond à 55 % (pas un voile diffus)
      const k = +p.intensite * e;
      lin.style.background = `linear-gradient(${a.toFixed(2)}deg,color-mix(in srgb,var(--${de}) ${k.toFixed(2)}%,var(--${vers})),color-mix(in srgb,var(--${de}) ${(.8 * k).toFixed(2)}%,var(--${vers})) 30%,var(--${vers}) 55%)`;
      // Le point chaud suit l'axe du dégradé (du côté coloré vers le fond), avec une ondulation perpendiculaire
      const wob = .05 * Math.sin(2 * Math.PI * t / 9);
      gsap.set(hot, { x: W * (.5 - Math.cos(rad) * (.5 - u) - Math.sin(rad) * wob), y: H * (.5 - Math.sin(rad) * (.5 - u) + Math.cos(rad) * wob), opacity: e });
    }, { M, fin: .5 });
  },
}));
