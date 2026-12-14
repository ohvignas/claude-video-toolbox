// Mise au point de titre : le titre sort du flou comme un objectif qui fait le point, encadré par des coins d'autofocus.
// Entrée : flou 16 → 0 px, échelle 1,12 → 1 (M.dur × 1,6, M.easeIn ; interlettrage fixe : il ferait changer le retour à la ligne) ; les quatre coins
// d'autofocus se resserrent de 130 % à 100 % autour du titre et passent du gris à l'accent quand le point est fait.
// Vie : push-in lent (1,5 %/s, au plus 4 %, linéaire) ; le point « respire » (flou 0 → 0,6 px → 0, période 1,8 s) et les coins battent (±3 %).
// Sortie : flou 0 → 16 px, échelle → 0,96, coins qui s'écartent à 120 % (M.easeOut).
MotionLib.register('mise-au-point-de-titre', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Mise au point de titre', duree: 3,
  use: 'Ouverture, titre de chapitre, révélation d\'un nom de produit',
  desc: 'Titre de 36 px (78 % de large au plus, coins compris dans le cadre) (réf. 480×270, ≥ --titre-min) qui sort d\'un flou de 16 px, échelle 1,12 → 1 (M.dur × 1,6, M.easeIn) ; quatre coins d\'autofocus qui se resserrent de 130 → 100 % et virent à l\'accent au point ; vie : push-in 1,5 %/s (≤ 4 %), flou qui respire (0 → 0,6 px, 1,8 s), coins qui battent ±3 % ; sortie : flou 16 px et coins à 120 % (M.easeOut).',
  params: { texte: 'Faites la *mise au point*' },
  html: p => `<div class="tx"><div class="tx-t mf-t" style="--fs:7.4cqmax;--fw:11cqw;max-width:78cqw">${fr.rich(p.texte, 'tx-a')}<div class="mf-af" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div></div>`,
  build(r, tl, T, p, M) {
    const t = r.querySelector('.mf-t'), af = r.querySelector('.mf-af'), corners = af.children, D = span(r, tl, 3);
    const dIn = Math.min(M.dur * 1.6, D * .4), dOut = Math.min(M.dur, D / 4);
    tl.fromTo(t, { opacity: 0, filter: 'blur(16px)', scale: 1.12 },
      { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(af, { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: dIn * .8, ease: M.easeIn }, dIn * .15)
      .fromTo(corners, { borderColor: T('--muted') }, { borderColor: T('--accent-light'), duration: .12, ease: 'none' }, dIn * .85)
      .to(t, { opacity: 0, filter: 'blur(16px)', scale: .96, duration: dOut, ease: M.easeOut }, D - dOut)
      .to(af, { scale: 1.2, duration: dOut, ease: M.easeOut }, D - dOut);
    // Vie : push-in sur un conteneur parent (le titre porte déjà l'échelle d'entrée), point qui respire, coins qui battent
    const box = r.querySelector('.tx');
    vie(tl, D, (s, e) => {
      const life = Math.max(0, Math.min(1, (s - dIn) / .3)) * (s < D - dOut ? 1 : 0);
      gsap.set(box, { scale: 1 + Math.min(.04, .015 * s) });
      if (life > 0) {
        t.style.filter = `blur(${((.3 - .3 * Math.cos(2 * Math.PI * (s - dIn) / 1.8)) * life).toFixed(3)}px)`;
        gsap.set(af, { scale: 1 + .03 * Math.sin(2 * Math.PI * (s - dIn) / 1.1) * life });
      }
    }, { M });
  },
}));
