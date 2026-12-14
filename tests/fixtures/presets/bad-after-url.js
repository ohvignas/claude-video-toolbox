// Témoin de test : une URL dans une chaîne ne masque pas la couleur en dur qui la suit sur la même ligne.
MotionLib.register('bad-after-url', () => ({
  cat: 'Fonds', name: 'Témoin URL', duree: 2,
  desc: 'Couleur après une URL.', use: 'Test du build',
  html: `<a href="https://exemple.fr/x">${'x'}</a><i style="color:#123456"></i>`,
  build(r, tl, _T, p, M) { tl.to(r, { opacity: 1, duration: M.dur, ease: M.easeIn }, 0); },
}));
