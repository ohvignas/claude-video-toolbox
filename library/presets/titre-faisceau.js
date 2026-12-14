// Titre au faisceau : petite ligne d'introduction puis titre mot par mot, posé sur un faisceau de lumière d'accent qui s'ouvre depuis le centre.
// Entrée : la petite ligne sort du flou (10 → 0 px, monte de 6 px, M.dur, M.easeIn) ; les mots du titre sortent du flou (14 → 0 px, ×1,1 → 1,
// M.dur, M.easeIn, décalage M.stagger + 0,02 s) ; les deux faisceaux s'ouvrent (scaleX 0 → 1, M.dur × 1,5, M.easeIn, 0,12 s d'écart).
// Vie : un reflet traverse les lettres (power1.inOut, 0,9 s) ; la nappe de lumière respire (×1 → 1,1, opacité 0,8 → 1, période 2,4 s) ;
// les faisceaux scintillent (largeur ±3 %) ; push-in 1,2 %/s. Sortie : le tout se floute (12 px) et s'efface (M.easeOut).
// Fond clair : le reflet prend la couleur d'accent (un reflet blanc effacerait les lettres).
MotionLib.register('titre-faisceau', ({ span, vie, fr, fondClair }) => ({
  cat: 'Texte & titres', name: 'Titre au faisceau', duree: 3.5,
  use: 'Présenter un produit, une série, un chapitre : petite ligne d\'introduction puis titre',
  desc: 'Petite ligne de 14 px (≥ --texte-min) puis titre de 36 px (réf. 480×270, ≥ --titre-min, sur deux lignes en 9:16) mot par mot (flou 14 → 0 px, ×1,1 → 1, M.dur, M.easeIn) ; faisceau d\'accent de 70 % de large + second faisceau de 44 % qui s\'ouvrent du centre (M.dur × 1,5) ; reflet qui traverse les lettres (power1.inOut, 0,9 s) ; nappe d\'accent qui respire (2,4 s) ; push-in 1,2 %/s ; sortie floue 12 px (M.easeOut).',
  params: { intro: 'Nouveau sur la chaîne', titre: 'Le montage *automatique*' },
  signature: { ease: 'power1.inOut', raison: 'Le reflet glisse sur les lettres comme sur une surface laquée : doux au départ et à l\'arrivée.' },
  html: p => `<div class="tx"><i class="fb-nappe"></i><div class="tx-col fb">
    <div class="tx-s fb-i">${fr.rich(p.intro)}</div>
    <div class="tx-t fb-tt" style="--fs:7.6cqmax;--fw:12.4cqw"><span class="fb-m">${fr.rich(p.titre, 'tx-a')}</span><span class="fb-sh" aria-hidden="true" data-layout-allow-occlusion>${fr.rich(p.titre, 'fb-no')}</span></div>
    <i class="fb-beam"></i><i class="fb-beam b2"></i></div></div>`,
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), col = r.querySelector('.fb'), nappe = r.querySelector('.fb-nappe'), beams = r.querySelectorAll('.fb-beam');
    const sh = r.querySelector('.fb-sh'), D = span(r, tl, 3.5), words = SplitText.create(r.querySelector('.fb-m'), { type: 'words' }).words;
    if (fondClair()) box.style.setProperty('--rqc', 'color-mix(in srgb,var(--accent) 85%,#fff)');
    const d = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .7, D / 5), st = Math.min(M.stagger + .02, D * .2 / Math.max(1, words.length));
    const tShine = Math.min(d * 2 + st * words.length, D - dOut - .95);
    tl.fromTo(r.querySelector('.fb-i'), { opacity: 0, filter: 'blur(10px)', y: 6 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: d, ease: M.easeIn }, 0)
      .fromTo(words, { opacity: 0, filter: 'blur(14px)', scale: 1.1 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: d, ease: M.easeIn, stagger: st }, d * .5)
      .fromTo(beams, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: (i) => i ? .6 : 1, duration: Math.min(M.dur * 1.5, D / 3), ease: M.easeIn, stagger: .12 }, d * .7)
      .fromTo(sh, { backgroundPosition: '130% 0' }, { backgroundPosition: '-30% 0', duration: .9, ease: 'power1.inOut' }, tShine)
      .to(col, { opacity: 0, filter: 'blur(12px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(nappe, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => {
      const b = .5 - .5 * Math.cos(2 * Math.PI * s / 2.4);
      if (s < D - dOut) gsap.set(nappe, { scale: (.6 + .4 * e) * (1 + .1 * b), opacity: e * (.8 + .2 * b) });
      gsap.set(beams[0], { scaleY: 1 + .3 * Math.sin(2 * Math.PI * s / .9) * e });
      gsap.set(col, { scale: 1 + Math.min(.05, .012 * s) });
      beams[0].style.width = (70 * (1 + .03 * Math.sin(2 * Math.PI * s / 1.3))).toFixed(2) + 'cqw';
    }, { M });
  },
}));
