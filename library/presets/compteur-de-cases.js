// Compteur de cases : un chiffre géant monte pendant que le trait coche une rangée de cases une à une ; à la fin la rangée se prolonge en flèche lumineuse qui file à droite.
// Entrée : le chiffre sort du flou (échelle 0,7 → 1, flou 10 → 0 px, M.dur × 1,2, M.easeIn), cases qui poussent (0,02 s d'écart). Vie : le chiffre monte de 1 à « nombre » en 1,3 s au plus
// (M.easeIn), une coche se trace par case (0,12 s) ; à « fin » s la flèche se dessine (0,5 s) et part vers la droite. Sortie : fondu + glissement de 12 px vers la gauche (0,3 s, M.easeOut).
MotionLib.register('compteur-de-cases', ({ span, vie, fr, esc }) => ({
  cat: 'Données', name: 'Compteur de cases', duree: 4,
  use: 'Une durée ou un nombre d\'étapes (jours, épisodes, modules) qui se remplit',
  desc: 'Chiffre de 24 cqmax (≥ --titre-min, chiffres tabulaires, dégradé lumineux) qui monte de 1 à « nombre » en 1,3 s au plus (M.easeIn) ; rangée de « nombre » cases (86 % du cadre, jusqu\'à 30) cochées une à une par un trait (0,12 s) ; à « fin » s la flèche se dessine (0,5 s) ; libellé 7 cqmax et sous-titre 4,6 cqmax (≥ --texte-min) ; côte à côte en 16:9, empilés en 9:16 ; sortie 0,3 s (M.easeOut).',
  params: { nombre: 13, libelle: 'jours', sous: 'pour *tout livrer*.', fin: 2.4 },
  html(p) {
    const n = Math.max(1, Math.min(30, Math.round(+p.nombre) || 13));
    return `<div class="ui"><div class="cc-col"><i class="ui-halo cc-halo"></i>
      <div class="cc-top"><b class="ui-num cc-n fr-a">1</b><div class="cc-txt"><div class="ui-ti cc-l">${esc(p.libelle)}</div><div class="cc-s">${fr.rich(p.sous, 'tx-a')}</div></div></div>
      <div class="cc-row">${Array.from({ length: n }, () => '<i class="cc-c"><svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5 L10 17.5 L19.5 7"/></svg></i>').join('')}</div><i class="ui-on cc-arrow"></i></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), cells = [...r.querySelectorAll('.cc-c')], ticks = [...r.querySelectorAll('.cc-c path')], n = cells.length, num = q('.cc-n'), o = { v: 0 };
    const dIn = Math.min(M.dur * 1.2, D / 4), dOut = Math.min(.3, D / 8), tc = Math.min(1.3, D * .35), fin = Math.max(tc + .3, Math.min(+p.fin || 2.4, D - dOut - .7)), per = Math.max(.02, Math.min(.12, tc / n));
    ticks.forEach(t => { t.style.strokeDasharray = '1 2'; t.style.strokeDashoffset = 1; }); num.textContent = '1';
    tl.fromTo(cells, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: .3, ease: M.easeIn, stagger: .02 }, 0)
      .fromTo(num, { scale: .7, opacity: 0, filter: 'blur(10px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .1)
      .fromTo(o, { v: 0 }, { v: n, duration: tc, ease: M.easeIn, onUpdate: () => { num.textContent = Math.max(1, Math.round(o.v * (+p.nombre || n) / n)); } }, .15)
      .fromTo(ticks, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: per, ease: 'none', stagger: tc / n }, .2)
      .fromTo([q('.cc-l'), q('.cc-s')], { opacity: 0, x: -10, filter: 'blur(6px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: M.dur, ease: M.easeIn, stagger: .15 }, .3)
      .fromTo(q('.cc-arrow'), { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .5, ease: M.easeIn }, fin)
      .to(q('.cc-arrow'), { x: 40, opacity: 0, duration: .4, ease: M.easeOut }, fin + .7)
      .to(q('.cc-col'), { x: -12, opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.cc-halo'), { opacity: .7 + .3 * Math.sin(s * 2) * e, scale: 1 + .03 * Math.min(1, s / D) }), { M });
  },
}));
