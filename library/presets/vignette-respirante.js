// Vignette qui respire : bords du cadre assombris (ou teintés d'une couleur du style) au-dessus de l'image.
// Entrée : la vignette se referme depuis l'extérieur (échelle 1,35 → 1, opacité 0 → force, M.dur, M.easeIn).
// Vie : elle respire (échelle 1 → 1,07, période « souffle » s, sine.inOut) et son centre glisse de ±2,5 % du cadre (période 11 s).
// Sortie : elle se rouvre (échelle → 1,3) et s'efface (M.easeOut). Fond clair : force × 0,6.
MotionLib.register('vignette-respirante', ({ span, fondClair }) => ({
  cat: 'Lumière & overlays', name: 'Vignette qui respire', duree: 6,
  use: 'Au-dessus d\'un plan : recentrer le regard, ambiance ciné, tension douce sous une voix off',
  desc: 'Vignette elliptique (claire jusqu\'à 36 % du rayon, pleine à 74 %) qui se referme (échelle 1,35 → 1, M.dur), respire (+7 %, 4 s, sine.inOut) et glisse de ±2,5 % ; sortie en s\'ouvrant (M.easeOut). Noire par défaut, ou teintée (couleur = accent…).',
  params: { force: .6, couleur: '', souffle: 4 },
  signature: { ease: 'sine.inOut', raison: 'Une respiration est symétrique : inspirer et expirer à la même vitesse, sans à-coup aux extrêmes.' },
  html: (p, esc) => `<div class="vr"><i style="--vc:${p.couleur ? `var(--${esc(p.couleur)})` : '#000'}"></i></div>`,
  build(r, tl, _T, p, M) {
    const v = r.querySelector('.vr i'), D = span(r, tl, 6), d = Math.min(M.dur, D / 3), W = r.clientWidth || 480, H = r.clientHeight || 270;
    const F = Math.max(0, Math.min(1, +p.force)) * (fondClair() ? .6 : 1), S = Math.max(1, +p.souffle || 4), life = D - 2 * d;
    tl.fromTo(v, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: F, duration: d, ease: M.easeIn }, 0);
    // Respiration : un nombre entier de demi-souffles qui remplit la vie, pour finir au repos avant la sortie
    const n = Math.max(2, 2 * Math.round(life / S));
    if (life > 0) tl.to(v, { scale: 1.07, duration: life / n, ease: 'sine.inOut', yoyo: true, repeat: n - 1 }, d);
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate: () => gsap.set(v, { x: W * .025 * Math.sin(2 * Math.PI * o.t / 11), y: H * .025 * Math.sin(2 * Math.PI * o.t / 7 + 1) }) }, 0);
    tl.to(v, { scale: 1.3, opacity: 0, duration: d, ease: M.easeOut }, D - d);
  },
}));
