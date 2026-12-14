// Fond uni : aplat d'une couleur du style sous n'importe quel preset.
// Entrée : la vignette et la lumière douce se posent (M.dur, M.easeIn). Vie : une lumière douce (--surface-2, 130 % du
// grand côté) dérive sur une ellipse de 9 % × 7 % du cadre et respire (±6 %), la vignette respire (60 → 100 %, triangle de 5 s) :
// assez pour que le plan ne soit jamais figé à la mesure (freezedetect), assez peu pour rester un aplat.
// Sortie : vignette et lumière retombent (M.easeOut) sur la dernière durée d'entrée du clip. Fond clair : vignette à 16 %.
MotionLib.register('fond-uni', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond uni', duree: 8,
  use: 'Fond neutre par défaut sous n\'importe quelle animation',
  desc: 'Aplat de la couleur du style (fond, surface ou accent) avec une lumière douce qui dérive (ellipse 9 % × 7 % du cadre, période 11 s) et une vignette qui respire (60 → 100 %, triangle de 5 s) ; entrée et sortie M.dur, sortie à 40 %.',
  params: { couleur: 'bg', vignette: true, lumiere: true },
  html: (p, esc) => `<div class="fd" style="background:var(--${esc(p.couleur)})">${p.lumiere ? '<i class="fd-lum"></i>' : ''}${p.vignette ? '<i class="vg"></i>' : ''}</div>`,
  build(r, tl, _T, p, M) {
    const vg = r.querySelector('.vg'), lum = r.querySelector('.fd-lum'), D = span(r, tl, 8);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, w = 2 * Math.PI / 11;
    if (vg && fondClair()) vg.style.boxShadow = 'inset 0 0 140px 30px rgba(0,0,0,.16)';   // sur fond clair, une vignette noire à 35 % salit l'image
    // Vignette en triangle (période 5 s, vitesse constante) : elle ne marque jamais d'arrêt, même quand la lumière s'inverse
    vie(tl, D, (t, e) => {
      if (vg) vg.style.opacity = e * (.6 + .4 * (1 - 2 * Math.abs(((t / 2.5) % 2) - 1)));
      if (lum) gsap.set(lum, { x: W * (-.12 + .09 * Math.sin(w * t)), y: H * (-.1 + .07 * Math.cos(w * t * .8)),
        scale: 1 + .06 * Math.sin(w * t * 1.7 + 1), opacity: .25 + .75 * e });
    }, { M, fin: .4 });
  },
}));
