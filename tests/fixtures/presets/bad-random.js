// Témoin de test : hasard non reproductible (doit être refusé).
MotionLib.register('bad-random', () => ({
  cat: 'Fonds', name: 'Hasard', duree: 2, desc: 'x', use: 'x',
  html: '<div></div>',
  build(r, tl, T, p, M) { tl.to(r.firstChild, { x: Math.random() * 10, duration: 1, ease: M.easeIn }, 0); },
}));
