// Témoin de test : ease en dur hors signature (doit être refusé).
MotionLib.register('bad-ease', () => ({
  cat: 'Fonds', name: 'Ease en dur', duree: 2, desc: 'x', use: 'x',
  html: '<div></div>',
  build(r, tl) { tl.to(r.firstChild, { x: 10, duration: 1, ease: 'power3.out' }, 0); },
}));
