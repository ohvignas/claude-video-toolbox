// Témoin de test : réglages aux noms réservés (lus par HyperFrames sur le .clip).
MotionLib.register('bad-reserved', () => ({
  cat: 'Fonds', name: 'Témoin réservé', duree: 2,
  desc: 'Réglages réservés.', use: 'Test du build',
  params: { start: 0, duration: 2, texte: 'ok' },
  html: '<i></i>',
  build(r, tl, _T, p, M) { tl.to(r, { opacity: 1, duration: M.dur, ease: M.easeIn }, 0); },
}));
