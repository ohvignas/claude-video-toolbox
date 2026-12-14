// Mot par mot : la phrase arrive un mot après l'autre, chacun monte en sortant du flou.
// Entrée : chaque mot monte de 0,5 em (≈ 17 px à 34 px de corps), flou 6 → 0 px, opacité 0 → 1, en M.dur, M.easeIn, décalé de M.stagger.
// Vie : push-in lent (1,2 %/s, au plus 5 %, linéaire) ; le mot clé (*…*) garde un halo d'accent qui respire (0,35 ± 0,15 em, souffles de 2,1 et 1,3 s).
// Sortie : les mots remontent de 0,3 em et s'effacent dans le flou (M.easeOut), décalés de M.stagger / 2, finis à la fin du clip.
// Texte : *mot* = mot clé en accent, « / » = retour à la ligne. Taille : 7 % du grand côté, jamais sous --titre-min ; en 9:16 la phrase passe à la ligne.
MotionLib.register('mot-par-mot', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Mot par mot', duree: 3,
  use: 'Accroche, phrase clé, sous-titre dynamique, titre de plan',
  desc: 'Phrase centrée de 34 px (réf. 480×270, ≥ --titre-min, retour à la ligne équilibré en 9:16) ; chaque mot monte de 0,5 em avec un flou 6 → 0 px (M.dur, M.easeIn, décalage M.stagger) ; push-in 1,2 %/s (≤ 5 %) et halo du mot clé qui respire (0,35 ± 0,15 em) ; sortie : mots qui remontent de 0,3 em dans le flou (M.easeOut, décalage M.stagger / 2).',
  params: { texte: 'Montez une vidéo en *dix minutes*' },
  html: p => `<div class="tx"><div class="tx-t mp-t">${fr.rich(p.texte, 'tx-a')}</div></div>`,
  build(r, tl, _T, p, M) {
    const t = r.querySelector('.mp-t'), D = span(r, tl, 3), w = SplitText.create(t, { type: 'words' }).words;
    const acc = [...t.querySelectorAll('.tx-a')], n = w.length, em = parseFloat(getComputedStyle(t).fontSize) || 34;
    // Entrée et sortie tiennent dans le clip même court : décalage réduit si la phrase est longue
    const st = Math.min(M.stagger, D * .25 / Math.max(1, n - 1)), d = Math.min(M.dur, D / 3), dOut = Math.min(M.dur * .7, D / 5);
    tl.fromTo(w, { y: .5 * em, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: d, ease: M.easeIn, stagger: st }, 0)
      .fromTo(t, { scale: 1 }, { scale: 1 + Math.min(.05, .012 * D), duration: D, ease: 'none' }, 0)
      .to(w, { y: -.3 * em, opacity: 0, filter: 'blur(6px)', duration: dOut, ease: M.easeOut, stagger: st / 2 }, D - dOut - st / 2 * (n - 1));
    vie(tl, D, (s, e) => {
      const h = (.35 + .1 * Math.sin(2 * Math.PI * s / 2.1) + .05 * Math.sin(2 * Math.PI * s / 1.3 + 1)) * e;
      acc.forEach(a => { a.style.textShadow = `0 0 ${h.toFixed(3)}em var(--glow)`; });
    }, { M });
  },
}));
