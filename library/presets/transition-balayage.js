// Transition balayage : calque sans texte posé à cheval sur une coupe, il masque le changement de plan par un balayage de lumière ou de trame.
// Trois modes (réglage « mode ») : reflet = faisceau en biais de 18° traversant le cadre avec un filet blanc et une lueur ; trame = bande de points d'accent
// qui descend et voile le plan ; flash = disque de lumière qui éclot au centre. Aucun bord net : tout est en dégradé.
// Entrée : le calque se pose (0,15 × durée au plus, M.easeIn). Vie : le balayage (0,78 × durée, power2.inOut), lueur de coupe au milieu du clip.
// Sortie : le calque s'efface (M.easeOut). Fond clair : reflet et flash prennent la couleur d'accent (du blanc s'y perdrait).
MotionLib.register('transition-balayage', ({ span, fondClair }) => ({
  cat: 'Transitions', name: 'Transition balayage', duree: 1.2,
  use: 'Calque posé sur une coupe (sans texte) : il masque le changement de plan, trois ambiances',
  desc: 'reflet : faisceau de 30 % de large en biais de 18° (flou 6 px) + filet blanc, balayage de gauche à droite (0,78 × durée, power2.inOut) et lueur plein cadre à la coupe ; trame : bande de points d\'accent (120 % × 70 % du cadre, pas de 7 px) qui descend en fondu sur ses bords, voile de fond à 55 % ; flash : disque de lumière qui grandit de ×0,2 à ×2,4 au centre puis s\'efface. Entrée et sortie : fondu M.easeIn / M.easeOut (≤ 0,15 × durée).',
  params: { mode: 'reflet' },
  signature: { ease: 'power2.inOut', raison: 'Un balayage de lumière accélère puis ralentit : il glisse sur le cadre au lieu de défiler à vitesse constante.' },
  html: (p, esc) => `<div class="tb tb-${/^(trame|flash)$/.test(p.mode) ? p.mode : 'reflet'}" data-layout-allow-occlusion><i class="tb-a" data-layout-allow-overflow></i><i class="tb-b"></i><i class="tb-c" data-layout-allow-overflow></i></div>`,
  build(r, tl, _T, p, M) {
    const root = r.querySelector('.tb'), a = r.querySelector('.tb-a'), b = r.querySelector('.tb-b'), c = r.querySelector('.tb-c');
    const D = span(r, tl, 1.2), sw = D * .78, t0 = D * .11, dE = Math.min(M.dur * .5, D * .15);
    if (fondClair()) root.classList.add('tb-clair');
    tl.fromTo(root, { opacity: 0 }, { opacity: 1, duration: dE, ease: M.easeIn }, 0)
      .to(root, { opacity: 0, duration: dE, ease: M.easeOut }, D - dE);
    if (root.classList.contains('tb-trame')) {
      tl.fromTo(a, { yPercent: -140 }, { yPercent: 140, duration: sw, ease: 'power2.inOut' }, t0)
        .fromTo(b, { opacity: 0 }, { opacity: .55, duration: sw / 2, ease: M.easeIn }, t0)
        .to(b, { opacity: 0, duration: sw / 2, ease: M.easeIn }, t0 + sw / 2);
    } else if (root.classList.contains('tb-flash')) {
      tl.fromTo(a, { scale: .2, opacity: 0 }, { scale: 2.4, opacity: 1, duration: sw * .45, ease: M.easeIn }, t0)
        .to(a, { opacity: 0, duration: sw * .55, ease: M.easeOut }, t0 + sw * .45)
        .fromTo(b, { opacity: 0 }, { opacity: .7, duration: sw * .3, ease: M.easeIn }, t0 + sw * .15)
        .to(b, { opacity: 0, duration: sw * .5, ease: M.easeIn }, t0 + sw * .45);
    } else {
      tl.fromTo(a, { xPercent: -260 }, { xPercent: 260, duration: sw, ease: 'power2.inOut' }, t0)
        .fromTo(c, { xPercent: -260 }, { xPercent: 260, duration: sw, ease: 'power2.inOut' }, t0 + .04)
        .fromTo(b, { opacity: 0 }, { opacity: .6, duration: sw * .3, ease: M.easeIn }, t0 + sw * .3)
        .to(b, { opacity: 0, duration: sw * .5, ease: M.easeIn }, t0 + sw * .6);
    }
  },
}));
