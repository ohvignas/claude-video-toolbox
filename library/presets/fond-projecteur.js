// Fond projecteur : un faisceau de lumière neutre tombe du haut sur le fond du style, avec sa tache au sol.
// Entrée : le projecteur s'allume, le faisceau s'ouvre (largeur 60 → 100 %, M.dur, M.easeIn).
// Vie : le faisceau balance de ±5° autour de son point d'accroche (période 6 s), la tache le suit (±5 % du cadre) ;
// faisceau et tache respirent ensemble (largeur ±5 %, échelle ±10 %, intensité 70 → 100 %, souffle en triangle de 4 s). Sortie : la lumière baisse à 40 % (M.easeOut).
// Fond sombre : lumière couleur du texte ; fond clair : une lumière blanche ne se verrait pas, gélatine couleur d'accent et vignette plus marquée.
MotionLib.register('fond-projecteur', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond projecteur', duree: 8,
  use: 'Mettre un sujet en scène au centre, intro, titre',
  desc: 'Faisceau neutre (texte à 16 → 0 %) et tache de lumière (11 %) tombés du haut ; allumage M.dur (faisceau 60 → 100 %), balancement ±5° (6 s), respiration ±10 % (triangle de 4 s), vignette ; sortie à 40 %.',
  params: { faisceau: true },
  html: p => `<div class="fd fd-proj">${p.faisceau ? '<i class="fd-beam"><b></b></i>' : ''}<i class="fd-spot"></i><i class="vg"></i></div>`,
  build(r, tl, _T, p, M) {
    const fd = r.querySelector('.fd'), beam = r.querySelector('.fd-beam'), spot = r.querySelector('.fd-spot'), vg = r.querySelector('.vg');
    const D = span(r, tl, 8), W = r.clientWidth || 480, clair = fondClair();
    fd.style.setProperty('--lum', clair ? 'var(--accent)' : 'var(--text)');
    if (clair) vg.style.boxShadow = 'inset 0 0 140px 40px rgba(0,0,0,.16)';
    spot.style.transform = 'none'; gsap.set(spot, { xPercent: -50 });
    vie(tl, D, (t, e) => {
      // Souffle en triangle (période 4 s, vitesse constante) : la lumière ne marque jamais d'arrêt, même quand le balancement s'inverse
      const sw = Math.sin(2 * Math.PI * t / 6), br = 1 - 2 * Math.abs(((t / 2) % 2) - 1);
      if (beam) gsap.set(beam, { rotation: 5 * sw, scaleX: (.6 + .4 * e) * (1 + .05 * br), opacity: e * (.85 + .15 * br) });
      gsap.set(spot, { x: -W * .05 * sw, scale: 1 + .1 * br, opacity: e * (.85 + .15 * br) });
      vg.style.opacity = .5 + .5 * e;
    }, { M, fin: .4 });
  },
}));
