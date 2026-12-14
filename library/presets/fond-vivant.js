// Fond vivant : aura de couleur qui respire et voyage, trame de points qui dérive ; la teinte glisse vers une
// seconde couleur du style par fondu entre deux auras (jamais de rotation de teinte hors palette).
// Entrée : l'aura s'ouvre (échelle .7 → 1, M.dur, M.easeIn). Vie : trajet en huit (±12 % × ±8 % du cadre, période « cycle » × 2),
// respiration (échelle ±12 %, opacité 70 → 100 %, période « cycle »), fondu vers « teinte » (0 → 60 % → 0, période « cycle » × 2),
// trame qui descend de 8 px/s. Sortie : l'aura retombe à 35 % (M.easeOut).
MotionLib.register('fond-vivant', ({ span, vie, fondClair }) => ({
  cat: 'Fonds animés', name: 'Fond vivant', duree: 8,
  use: 'Sous tous les plans : fond jamais figé, discret',
  desc: 'Aura (84 % du grand côté) qui s\'ouvre (M.dur), voyage en huit (±12 % × ±8 %), respire (±12 %, 4 s) et glisse par fondu (8 s) vers l\'accent secondaire mêlé au fond à 55 % (une seconde valeur, même si le style n\'a qu\'une couleur) ; trame de points qui descend de 8 px/s ; sortie à 35 %.',
  params: { couleur: 'accent', teinte: 'accent-2', intensite: .9, cycle: 4 },
  html: (p, esc) => `<div class="fd fd-fv"><i class="fv" style="--tc:var(--${esc(p.couleur)})"></i><i class="fv" style="--tc:color-mix(in srgb,var(--${esc(p.teinte)}) 55%,var(--bg))"></i><i class="fd-dots"></i></div>`,
  build(r, tl, _T, p, M) {
    const [a, b] = r.querySelectorAll('.fv'), dots = r.querySelector('.fd-dots'), D = span(r, tl, 8);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, P = Math.max(1, +p.cycle || 4), I = Math.max(0, +p.intensite) * (fondClair() ? .55 : 1);
    vie(tl, D, (t, e) => {
      const w = 2 * Math.PI / (2 * P), br = .5 - .5 * Math.cos(2 * Math.PI * t / P), mix = .6 * (.5 - .5 * Math.cos(w * t));
      const x = W * (.5 + .12 * Math.sin(w * t)), y = H * (.5 + .08 * Math.sin(2 * w * t)), s = (.7 + .3 * e) * (1 + .12 * br);
      gsap.set(a, { x, y, scale: s, opacity: I * e * (.7 + .3 * br) * (1 - mix) });
      gsap.set(b, { x: x + W * .03, y: y - H * .03, scale: s * 1.05, opacity: I * e * (.7 + .3 * br) * mix * 1.4 });
      gsap.set(dots, { y: 8 * t % 8, opacity: .5 * (.3 + .7 * e) });
    }, { M, fin: .35 });
  },
}));
