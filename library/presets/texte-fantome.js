// Texte fantôme : la phrase arrive de la droite en sortant du flou, suivie de deux échos d'accent qui la rattrapent et s'y fondent ;
// elle tient en dérivant, puis repart vers la gauche dans le flou, les échos traînant derrière elle.
// Entrée : glisse de 60 % de sa largeur, flou 10 → 0 px (M.dur × 1,5, M.easeIn) ; échos (opacité 0,4 et 0,2) en retard de 0,08 et 0,16 s.
// Vie : dérive lente de +2 % à -2 % de sa largeur (linéaire) ; les échos restent fondus dans la phrase.
// Sortie : glisse de -60 %, flou 0 → 10 px (M.dur × 1,2, M.easeOut) ; les échos réapparaissent et suivent avec le même retard.
MotionLib.register('texte-fantome', ({ span, fr }) => ({
  cat: 'Texte & titres', name: 'Texte fantôme', duree: 3,
  use: 'Transition entre deux idées, phrase de passage, « puis… », « ensuite… »',
  desc: 'Phrase de 34 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) qui entre de 60 % de sa largeur par la droite, flou 10 → 0 px (M.dur × 1,5, M.easeIn), suivie de deux échos d\'accent (0,4 et 0,2, retards 0,08 et 0,16 s) ; dérive +2 → -2 % ; sortie vers la gauche dans le flou, échos qui reviennent en 0,08 s puis traînent (M.easeOut).',
  params: { texte: 'Puis on *automatise*' },
  html: p => { const h = fr.rich(p.texte, 'tx-a'); return `<div class="tx"><div class="tx-t fa"><span class="fa-e" aria-hidden="true">${h}</span><span class="fa-e" aria-hidden="true">${h}</span><span class="fa-m">${h}</span></div></div>`; },
  build(r, tl, _T, p, M) {
    const [e2, e1, m] = r.querySelector('.fa').children, D = span(r, tl, 3);
    const dIn = Math.min(M.dur * 1.5, D / 3), dOut = Math.min(M.dur * 1.2, D / 4);
    const layers = [[m, 1, 0], [e1, .4, .08], [e2, .2, .16]];
    layers.forEach(([el, a, lag]) => {
      tl.fromTo(el, { xPercent: 60, opacity: 0, filter: 'blur(10px)' }, { xPercent: 2, opacity: a, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, lag);
      if (el !== m) tl.to(el, { opacity: 0, duration: .25, ease: M.easeOut }, lag + dIn);
      else tl.fromTo(el, { xPercent: 2 }, { xPercent: -2, duration: D - dIn - dOut, ease: 'none', immediateRender: false }, dIn);
      // Échos : ils reviennent en 0,08 s juste avant la sortie (pas d'apparition sèche)
      if (el !== m) tl.fromTo(el, { xPercent: -2, opacity: 0 }, { opacity: a, duration: .08, ease: 'none', immediateRender: false }, D - dOut + lag - .08);
      tl.fromTo(el, { xPercent: -2, opacity: el === m ? 1 : a }, { xPercent: -60, opacity: 0, filter: 'blur(10px)', duration: dOut - lag, ease: M.easeOut, immediateRender: false }, D - dOut + lag);
    });
  },
}));
