// Fond grille : grille fine aux lignes du style, fondue sur les bords, qu'une lumière d'accent parcourt.
// Entrée : la grille se dévoile depuis le centre (masque de 0 à 70 %, M.dur, M.easeIn).
// Vie : la grille glisse d'un pas en diagonale sur le clip (linéaire) ; une lumière (accent clair, rayon 36 %)
// traverse en biais de 15 % à 85 % du cadre en ondulant : elle allume les lignes sur son passage.
// Sortie : la grille retombe à 40 % (M.easeOut).
MotionLib.register('fond-grille', ({ span, vie }) => ({
  cat: 'Fonds', name: 'Fond grille', duree: 8,
  use: 'Sujets tech, interface, tutoriel',
  desc: 'Grille de 32 px (lignes --line de 2 px en 1080p) dévoilée depuis le centre (M.dur), qui glisse d\'un pas en diagonale ; une lumière d\'accent la parcourt en biais (15 → 85 % du cadre) ; sortie à 40 %.',
  params: { pas: 32, lumiere: true },
  html: p => `<div class="fd"><i class="fd-grid"></i>${p.lumiere ? '<i class="fd-grid hi"></i>' : ''}</div>`,
  build(r, tl, _T, p, M) {
    const grids = [...r.querySelectorAll('.fd-grid')], hi = r.querySelector('.fd-grid.hi'), D = span(r, tl, 8), pas = Math.max(4, +p.pas || 32);
    grids.forEach(g => g.style.backgroundSize = `${pas}px ${pas}px`);
    vie(tl, D, (t, e) => {
      const rev = t < D / 2 ? e : 1;   // dévoilement à l'entrée seulement ; à la sortie la grille s'estompe sans se refermer
      grids.forEach(g => { gsap.set(g, { x: pas * t / D, y: pas * t / D }); g.style.setProperty('--gr', (70 * rev).toFixed(2) + '%'); });
      grids[0].style.opacity = .4 + .6 * e;
      if (hi) {
        const u = t / D;
        hi.style.setProperty('--mx', (15 + 70 * u).toFixed(2) + '%');
        hi.style.setProperty('--my', (30 + 40 * u + 8 * Math.sin(2 * Math.PI * t / 5)).toFixed(2) + '%');
        hi.style.opacity = .75 * e;
      }
    }, { M, fin: 0 });
  },
}));
