// Fuite de lumière : nappes de lumière de pellicule qui entrent par un bord, traversent l'image et s'éteignent.
// Calque transparent à poser au-dessus d'un plan (mode écran : il ne fait qu'éclaircir).
// Entrée : la fuite fleurit depuis le bord (M.dur, M.easeIn). Vie : la nappe principale (accent clair, 120 % du grand côté)
// glisse de 105 % à 55 % du cadre, la nappe secondaire (accent secondaire) la suit en retard, le cœur blanc et la traînée
// anamorphique (170 % de large, 2 % de haut) culminent au milieu du clip ; intensité qui vacille (±12 %, sinus à 5,3 et 8,1 rad/s).
// Sortie : tout s'éteint (M.easeOut). Fond clair : mode normal à 50 % (l'écran ne se verrait pas), sans cœur blanc, traînée teintée.
MotionLib.register('fuite-de-lumiere', ({ span, vie, fondClair }) => ({
  cat: 'Lumière & overlays', name: 'Fuite de lumière', duree: 4,
  use: 'Au-dessus d\'un plan : chaleur, nostalgie, passage d\'une idée à l\'autre, ouverture ou fin de film',
  desc: 'Nappes floues (accent clair 120 %, accent secondaire 90 % du grand côté) qui entrent par un bord (M.dur), glissent de 105 → 55 % du cadre, cœur blanc et traînée anamorphique au milieu du clip, vacillement ±12 % ; sortie M.easeOut. Calque transparent en mode écran, posé volontairement sur le texte (data-layout-allow-occlusion).',
  params: { cote: 'droite', couleur: 'accent-light', intensite: .85 },
  html: (p, esc) => `<div class="fl" style="--tc:var(--${esc(p.couleur)})" data-layout-allow-occlusion>${['b', 'a', 'c', 's'].map(k => `<i class="fl-${k}" data-layout-allow-occlusion></i>`).join('')}</div>`,
  build(r, tl, _T, p, M) {
    const fl = r.querySelector('.fl'), [b, a, c, s] = fl.children, D = span(r, tl, 4), clair = fondClair();
    const W = r.clientWidth || 480, H = r.clientHeight || 270, I = Math.max(0, +p.intensite) * (clair ? .5 : 1);
    const X = f => W * (p.cote === 'gauche' ? 1 - f : f);   // abscisse depuis le bord d'entrée
    // Fond clair : mode normal ; sans cœur blanc (il ferait un anneau troué) et traînée teintée d'accent clair au lieu de blanc
    if (clair) {
      fl.style.mixBlendMode = 'normal'; c.style.display = 'none';
      s.style.background = 'radial-gradient(closest-side,color-mix(in srgb,var(--accent-light) 70%,transparent),color-mix(in srgb,var(--tc) 35%,transparent) 35%,transparent)';
    }
    vie(tl, D, (t, e) => {
      const u = t / D, peak = Math.sin(Math.PI * u), flick = 1 + .07 * Math.sin(5.3 * t) + .05 * Math.sin(8.1 * t + 1);
      const k = I * e * flick, ax = 1.05 - .5 * u, ay = .32 + .06 * Math.sin(2 * Math.PI * t / 5);
      gsap.set(a, { x: X(ax), y: H * ay, scale: .8 + .25 * u, opacity: k * (.75 + .25 * peak) });
      gsap.set(b, { x: X(ax + .22), y: H * (.78 - .08 * u), scale: .9 + .2 * peak, opacity: k * .7 });
      gsap.set(c, { x: X(ax - .06), y: H * (ay + .02), scale: .6 + .5 * peak, opacity: k * peak });
      gsap.set(s, { x: X(ax - .04), y: H * (ay + .02), scaleX: .5 + .6 * peak, opacity: k * peak * peak * .9 });
    }, { M, fin: 0 });
  },
}));
