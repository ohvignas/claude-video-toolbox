// Fond aurore : trois nappes de lumière floues aux couleurs du style, à poser sous du verre.
// Entrée : les nappes s'ouvrent (échelle .7 → 1, opacité 0 → intensité) en décalé (M.dur, M.easeIn, M.stagger).
// Vie : chaque nappe suit sa propre ellipse lente (périodes 13, 17 et 19 s, amplitude 14 % × 12 % du cadre) :
// les recouvrements changent sans cesse, jamais d'arrêt. Sortie : elles retombent à 35 % (M.easeOut).
// Fond sombre : nappes en mode écran (elles s'additionnent) ; fond clair : mode normal, intensité × 0,6.
MotionLib.register('fond-aurore', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond aurore', duree: 8,
  use: 'Sous des cartes en verre (.glass, cartes 3D) : donne quelque chose à flouter',
  desc: 'Trois nappes floues (accent, accent secondaire, accent clair, mêlés au fond à 100, 70 et 45 % : trois valeurs même si le style n\'a qu\'une couleur ; 78 % du grand côté) qui s\'ouvrent en décalé (M.dur, M.stagger), puis dérivent sur des ellipses de 14 % × 12 % du cadre (périodes 13 à 19 s) ; sortie à 35 % (M.easeOut).',
  params: { intensite: .55, couleurs: 'accent accent-2 accent-light' },
  html: (p, esc) => `<div class="fd fd-aur">${String(p.couleurs).split(/\s+/).filter(Boolean).slice(0, 4)
    .map((c, i) => `<i style="--tc:color-mix(in srgb,var(--${esc(c)}) ${[100, 70, 45, 80][i]}%,var(--bg))"></i>`).join('')}</div>`,
  build(r, tl, _T, p, M) {
    const D = span(r, tl, 8), W = r.clientWidth || 480, H = r.clientHeight || 270, clair = fondClair();
    const I = Math.max(0, Math.min(1, +p.intensite)) * (clair ? .6 : 1);
    // Centre, amplitude et période de chaque nappe (fractions du cadre) : trois trajectoires qui ne se répètent pas ensemble
    const path = [[.2, .25, .14, .12, 13, 0], [.82, .6, .12, .1, 17, 2], [.45, .92, .14, .08, 19, 4], [.6, .1, .1, .1, 23, 1]];
    const blobs = [...r.querySelectorAll('.fd-aur i')], d = Math.min(M.dur, D / 3), eIn = gsap.parseEase(M.easeIn);
    if (!clair) blobs.forEach(b => b.style.mixBlendMode = 'screen');
    vie(tl, D, (t, e) => blobs.forEach((b, i) => {
      const [x, y, ax, ay, per, ph] = path[i], w = 2 * Math.PI / per;
      const k = t < D - d ? eIn(Math.max(0, Math.min(1, (t - i * M.stagger) / d))) : e;   // entrée décalée de M.stagger
      gsap.set(b, { x: W * (x + ax * Math.sin(w * t + ph)), y: H * (y + ay * Math.cos(w * t * .9 + ph)),
        scale: .7 + .3 * k + .05 * Math.sin(w * t * 1.3), opacity: I * k });
    }), { M, fin: .35 });
  },
}));
