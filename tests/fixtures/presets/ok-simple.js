// Témoin de test : preset minimal conforme (entrée → vie → sortie, couleurs et eases du style).
MotionLib.register('ok-simple', ({ T, M }) => ({
  cat: 'Texte & titres', name: 'Témoin simple', duree: 3,
  desc: 'Un mot entre, respire, sort.', use: 'Test du build',
  params: { texte: 'Bonjour' },
  html: (p, esc) => `<div class="t" style="color:var(--text);text-shadow:0 0 8px rgba(0,0,0,.4)">${esc(p.texte)}</div>`,
  build(r, tl, _T, p, M) {
    const el = r.firstChild;
    tl.from(el, { y: 20, opacity: 0, duration: M.dur, ease: M.easeIn }, 0)
      .to(el, { scale: 1.04, duration: 1.5, ease: 'none' }, M.dur)
      .to(el, { opacity: 0, duration: .4, ease: M.easeOut }, 2.6);
  },
}));
