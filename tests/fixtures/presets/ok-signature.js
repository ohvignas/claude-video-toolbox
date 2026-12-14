// Témoin de test : ease en dur déclaré comme signature du preset (accepté).
MotionLib.register('ok-signature', () => ({
  cat: 'Logo & marque', name: 'Signature', duree: 2, desc: 'x', use: 'x',
  signature: { ease: 'back.out(1.7)', raison: 'Le dépassement fait le geste du preset.' },
  html: '<div></div>',
  build(r, tl, T, p, M) {
    tl.from(r.firstChild, { scale: 0, duration: .8, ease: 'back.out(1.7)' }, 0)
      .to(r.firstChild, { opacity: 0, duration: .4, ease: M.easeOut }, 1.6);
  },
}));
