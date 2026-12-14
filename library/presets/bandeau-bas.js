// Bandeau bas : « lower third » en verre, avatar à initiales cerclé d'un anneau de lumière, nom, fonction et filet d'accent.
// Entrée : l'avatar se pose (×0,4 → 1, M.dur × 0,8, M.easeIn), le bandeau se déroule de gauche à droite (révélation par masque, M.dur × 1,2, M.easeIn),
// les deux lignes de texte montent de leur masque (décalage M.stagger × 1,5), le filet se trace (scaleX 0 → 1).
// Vie : l'anneau tourne (70°/s), le dégradé du filet défile (30 %/s), le bandeau flotte de ±1,2 px (période 4,8 s).
// Sortie : les lignes repartent vers le haut, le bandeau se replie vers la gauche, l'avatar rétrécit (M.easeOut).
MotionLib.register('bandeau-bas', ({ span, vie }) => ({
  cat: 'Bandeaux', name: 'Bandeau bas', duree: 4.5,
  use: 'Nom et fonction d\'un intervenant, crédit, source d\'une image',
  desc: 'Bandeau en verre en bas à gauche (6 % du grand côté du bord, 12 % de la hauteur du bas ; 24 % en 9:16, au-dessus des zones d\'interface) ; avatar de 9,6 % du grand côté avec initiales (auto depuis le nom) et anneau conique qui tourne ; nom de 24 px et fonction de 14 px (réf. 480×270, ≥ --texte-min) ; déroulé M.dur × 1,2, lignes masquées qui montent, filet d\'accent qui se trace puis dont le dégradé défile ; flottement ±1,2 px ; sortie : repli vers la gauche (M.easeOut).',
  params: { nom: 'Camille Durand', titre: 'Réalisatrice, studio Lumen', initiales: '' },
  html: (p, esc) => {
    const ini = (p.initiales || String(p.nom).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('')).toUpperCase().slice(0, 3);
    return `<div class="bb"><div class="glass bb-box"><div class="bb-av"><i class="bb-ring"></i><span>${esc(ini)}</span></div>
      <div class="bb-tx"><div class="bb-l"><b>${esc(p.nom)}</b></div><div class="bb-l"><small>${esc(p.titre)}</small></div></div><i class="bb-bar"></i></div></div>`;
  },
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.bb-box'), av = r.querySelector('.bb-av'), ring = r.querySelector('.bb-ring'), bar = r.querySelector('.bb-bar'), lines = r.querySelectorAll('.bb-l > *');
    const D = span(r, tl, 4.5), dIn = Math.min(M.dur * 1.2, D / 3), dOut = Math.min(M.dur * .8, D / 4);
    const shut = 'inset(-40% 100% -80% -10%)', open = 'inset(-40% -10% -80% -10%)';   // marges négatives : l'ombre du verre n'est pas rognée
    tl.fromTo(av, { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: dIn * .67, ease: M.easeIn }, 0)
      .fromTo(box, { clipPath: shut }, { clipPath: open, duration: dIn, ease: M.easeIn }, dIn * .12)
      .fromTo(lines, { yPercent: 115 }, { yPercent: 0, duration: dIn * .8, ease: M.easeIn, stagger: M.stagger * 1.5 }, dIn * .45)
      .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: dIn * 1.1, ease: M.easeIn }, dIn * .5)
      .to(lines, { yPercent: -115, duration: dOut * .7, ease: M.easeOut, stagger: M.stagger }, D - dOut)
      .to(box, { clipPath: shut, duration: dOut, ease: M.easeOut }, D - dOut * .85)
      .to(av, { scale: .4, opacity: 0, duration: dOut * .8, ease: M.easeOut }, D - dOut * .8)
      .set(bar, { transformOrigin: '100% 50%' }, D - dOut)
      .to(bar, { scaleX: 0, duration: dOut * .8, ease: M.easeOut }, D - dOut);
    vie(tl, D, (t, e) => {
      ring.style.transform = `rotate(${(t * 70).toFixed(2)}deg)`;
      bar.style.backgroundPosition = `${(-t * 30 % 100).toFixed(2)}% 0`;
      gsap.set(box, { y: Math.sin(2 * Math.PI * t / 4.8) * 1.2 * e });
    }, { M });
  },
}));
