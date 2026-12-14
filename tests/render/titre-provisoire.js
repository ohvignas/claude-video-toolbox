// Titre provisoire du test de rendu (tests/render/), jamais livré dans library/presets (preset « titre-test »).
// Fichier nommé titre-provisoire.js : un nom en -test.js serait pris pour un test par « node --test tests/ ».
// Entrée : monte de 24 px et apparaît (M.dur, M.easeIn), filet d'accent qui se déploie.
// Vie : zoom lent 1 → 1.04 (linéaire). Sortie : remonte de 16 px et s'efface (M.easeOut), finie à la fin du clip.
MotionLib.register('titre-test', ({ span }) => ({
  cat: 'Texte & titres', name: 'Titre de test', duree: 4,
  desc: 'Titre centré 26 px (réf. 480×270), entrée 24 px M.dur, zoom 1.04, sortie 16 px.', use: 'Test de rendu HyperFrames',
  params: { texte: 'Titre de test' },
  html: (p, esc) => `<div class="tt" style="font-family:var(--font-title);font-weight:var(--title-weight);letter-spacing:var(--title-tracking);color:var(--text);font-size:26px;line-height:1.05;text-align:center;max-width:88%">${esc(p.texte)}<i class="tt-bar" style="display:block;height:3px;width:60%;margin:8px auto 0;border-radius:2px;background:var(--accent)"></i></div>`,
  build(r, tl, _T, p, M) {
    const t = r.querySelector('.tt'), bar = r.querySelector('.tt-bar'), D = span(r, tl, 4), d = Math.min(M.dur, D / 3);
    tl.fromTo(t, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: d, ease: M.easeIn }, 0)
      .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: d, ease: M.easeIn }, d / 2)
      .fromTo(t, { scale: 1 }, { scale: 1.04, duration: D - 2 * d, ease: 'none' }, d)
      .to(t, { y: -16, opacity: 0, duration: d, ease: M.easeOut }, D - d);
  },
}));
