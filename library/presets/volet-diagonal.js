// Volet diagonal : trois panneaux en biais (20°) traversent le cadre, le recouvrent entièrement à la coupe, puis le libèrent dans le même sens.
// Calque sans texte posé à cheval sur une coupe : le plan change pendant que l'écran est couvert (au milieu du clip).
// Entrée : les panneaux arrivent l'un après l'autre (0,05 × durée d'écart, 0,35 × durée chacun, M.easeIn) : clair, violet (trame de points), accent.
// Vie : le panneau du dessus dérive de 1,5 % de la largeur pendant la coupe (jamais figé). Sortie : le dessus part le premier, les autres suivent
// (M.easeOut) : les couleurs se découvrent dans l'ordre inverse de leur arrivée. Fond clair : noir, accent, blanc cerclés de noir.
MotionLib.register('volet-diagonal', ({ span, vie, fondClair }) => ({
  cat: 'Transitions', name: 'Volet diagonal', duree: 1.2,
  use: 'Calque posé sur une coupe : enchaîner deux plans avec une signature graphique forte (changement de séquence, de chapitre)',
  desc: 'Trois panneaux en biais de 20° (couleurs du style : accent clair, violet à trame de points, accent) qui traversent le cadre de gauche à droite (ou à droite à gauche) : arrivée M.easeIn (0,35 × durée chacun, 0,05 × durée d\'écart), plan entièrement couvert au milieu du clip (0,1 × durée, dérive de 1,5 %), départ M.easeOut dans l\'ordre inverse. Filet blanc sur le bord d\'attaque, halo --glow.',
  params: { sens: 'droite' },
  html: () => '<div class="vd" data-layout-allow-occlusion><i class="vd-p p1" data-layout-allow-overflow></i><i class="vd-p p2" data-layout-allow-overflow></i><i class="vd-p p3" data-layout-allow-overflow></i></div>',
  build(r, tl, _T, p, M) {
    const root = r.querySelector('.vd'), ps = [...r.querySelectorAll('.vd-p')], D = span(r, tl, 1.2);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, tan = Math.tan(20 * Math.PI / 180);
    if (/gauche/i.test(p.sens)) root.style.transform = 'scaleX(-1)';   // sens inverse : le calque entier est retourné
    const pw = W + H * tan + 8, L = -(H * tan / 2 + 4), off = W + H * tan + 24;   // largeur du panneau, bord gauche couvrant, distance de sortie
    const cols = fondClair() ? ['--text', '--accent', '--surface'] : ['--accent-light', '--accent-2', '--accent'];
    root.style.setProperty('--ve', fondClair() ? 'var(--text)' : 'rgba(255,255,255,.7)');
    const s = D * .05, dp = D * .35, hold = D * .1, E0 = 2 * s + dp + hold;
    ps.forEach((el, i) => {
      el.style.setProperty('--v', `var(${cols[i]})`);
      gsap.set(el, { left: L, width: pw, skewX: -20 });
      tl.fromTo(el, { x: -(off + pw) }, { x: 0, duration: dp, ease: M.easeIn }, i * s)
        .to(el, { x: off + pw, duration: dp, ease: M.easeOut }, E0 + (2 - i) * s);
    });
    // Vie : le dessus dérive pendant la coupe (sans cela le plan couvert serait une image fixe)
    tl.to(ps[2], { xPercent: 1.5, duration: hold + .01, ease: 'none' }, 2 * s + dp);
  },
}));
