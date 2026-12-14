// Révélation avec traînée : une bande de lumière d'accent balaie le cadre et révèle un mot géant, étiré puis rendu à sa forme,
// suivi de deux copies fantômes au trait qui rattrapent le mot.
// Entrée : la bande traverse de -120 % à 380 % de sa largeur (power4.inOut, 1,1 s au plus) ; le mot part étiré ×1,5 en largeur, décalé de -12 %
// et revient à ×1 (M.dur × 1,4, M.easeIn), les fantômes (contour accent, opacité 0,6) le suivent avec 0,06 s de retard puis s'effacent.
// Vie : l'interlettrage s'ouvre lentement (style → +0,04 em, linéaire) et le mot avance (push-in 1 %/s).
// Sortie : le mot s'écrase à ×0,6 en largeur vers la droite dans un flou de 8 px, les fantômes ressortent derrière lui (M.easeOut).
MotionLib.register('revelation-avec-trainee', ({ span, esc }) => ({
  cat: 'Texte & titres', name: 'Révélation avec traînée', duree: 3,
  use: 'Un mot qui claque : titre d\'un chiffre, d\'un concept, d\'une marque, plan d\'impact',
  desc: 'Mot unique géant (≈ 80 px réf. 480×270, ≈ 65 px en 9:16, ≥ --titre-min ; un mot trop long est réduit pour tenir dans 88 % de la largeur, 80 % en 9:16, quitte à passer sous --titre-min pour rester dans le cadre) révélé par une bande d\'accent inclinée de 14° (power4.inOut, ≤ 1,1 s) ; étirement ×1,5 → 1 et glissé de 12 % (M.dur × 1,4, M.easeIn), deux fantômes au trait accent qui suivent à 0,06 s ; vie : interlettrage +0,04 em et push-in 1 %/s ; sortie : écrasé ×0,6 vers la droite, flou 8 px (M.easeOut).',
  params: { mot: 'Impact' },
  signature: { ease: 'power4.inOut', raison: 'La bande de lumière est un coup de balai : départ lent, traversée fulgurante, freinage sec.' },
  html: p => { const m = esc(p.mot); return `<div class="tx"><div class="rv-w tx-t" style="--fs:16.5cqmax;--fw:24cqw;max-width:none"><span class="rv-g">${m}</span><span class="rv-g">${m}</span><span class="rv-m">${m}</span></div><i class="rv-band"></i></div>`; },
  build(r, tl, T, p, M) {
    const box = r.querySelector('.tx'), w = r.querySelector('.rv-w'), main = r.querySelector('.rv-m'), gh = r.querySelectorAll('.rv-g'), band = r.querySelector('.rv-band'), D = span(r, tl, 3);
    // Un seul mot ne peut pas passer à la ligne : corps réduit pour tenir dans 88 % de la largeur
    const fit = () => { const max = (box.clientWidth < box.clientHeight ? .8 : .88) * box.clientWidth, cur = w.scrollWidth; if (cur > max) w.style.fontSize = parseFloat(getComputedStyle(w).fontSize) * max / cur + 'px'; };
    fit(); document.fonts && document.fonts.ready.then(fit);
    const dIn = Math.min(M.dur * 1.4, D / 3), dOut = Math.min(M.dur, D / 4), sw = Math.min(1.1, D / 3), ls = parseFloat(T('--title-tracking')) || 0;
    tl.fromTo(band, { xPercent: -120, opacity: 1 }, { xPercent: 380, duration: sw, ease: 'power4.inOut' }, 0)
      .fromTo(main, { scaleX: 1.5, xPercent: -12, opacity: 0 }, { scaleX: 1, xPercent: 0, opacity: 1, duration: dIn, ease: M.easeIn }, sw * .3)
      .fromTo(gh, { scaleX: 1.5, xPercent: -12, opacity: .6 }, { scaleX: 1, xPercent: 0, opacity: 0, duration: dIn, ease: M.easeIn, stagger: .06 }, sw * .3 + .06)
      .fromTo(w, { letterSpacing: ls + 'em' }, { letterSpacing: ls + .04 + 'em', duration: D, ease: 'none' }, 0)
      .fromTo(box, { scale: 1 }, { scale: 1 + .01 * D, duration: D, ease: 'none' }, 0)
      .to(main, { scaleX: .6, xPercent: 14, opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .fromTo(gh, { scaleX: 1, xPercent: 0, opacity: .5 }, { scaleX: .7, xPercent: 20, opacity: 0, duration: dOut, ease: M.easeOut, stagger: .05, immediateRender: false }, D - dOut);
  },
}));
