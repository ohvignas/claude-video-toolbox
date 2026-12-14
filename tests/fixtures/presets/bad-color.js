// Témoin de test : couleur hexadécimale en dur (doit être refusé).
MotionLib.register('bad-color', () => ({
  cat: 'Fonds', name: 'Couleur en dur', duree: 2, desc: 'x', use: 'x',
  html: '<div style="background:#E6007E"></div>',
  build(r, tl, T, p, M) { tl.to(r.firstChild, { opacity: 0, duration: 1, ease: M.easeOut }, 1); },
}));
