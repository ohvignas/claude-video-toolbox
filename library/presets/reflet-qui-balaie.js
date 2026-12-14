// Reflet qui balaie : un reflet en biais traverse les lettres d'une phrase (le fond n'est jamais touché).
// Entrée : la phrase monte de 10 px en se nettoyant d'un flou de 6 px (M.dur, M.easeIn).
// Vie : push-in lent (1,2 % par seconde, au plus 6 %, linéaire) ; reflet de « balayage » s, puis « pause » s, répété tant qu'il reste du temps ;
// le mot clé s'illumine quand le reflet passe dessus et garde un halo qui respire (6 ± 5 px). Sortie : la phrase monte de 8 px et s'efface (M.easeOut).
// Fond clair : le reflet prend la couleur d'accent (un reflet blanc effacerait les lettres).
MotionLib.register('reflet-qui-balaie', ({ span, vie, fondClair }) => ({
  cat: 'Lumière & overlays', name: 'Reflet qui balaie', duree: 4,
  use: 'Mettre un mot ou une promesse en valeur, plan de fin, slogan',
  desc: 'Phrase de 34 px (réf. 480×270, retour à la ligne équilibré en 9:16) qui entre en 10 px et 6 px de flou (M.dur) ; reflet en biais de 105° (1,2 s, power2.inOut) puis 1 s de pause, répété ; mot clé qui s\'illumine au passage et garde un halo de 6 ± 5 px qui respire ; push-in 1,2 %/s (≤ 6 %) ; sortie M.easeOut.',
  params: { texte: 'Mettez en ', accent: 'lumière', balayage: 1.2, pause: 1 },
  signature: { ease: 'power2.inOut', raison: 'Un reflet sur une surface courbe accélère puis ralentit : il doit glisser, pas défiler.' },
  html: (p, esc) => `<div class="rq"><div class="rq-t">${esc(p.texte)}<span class="gv-a">${esc(p.accent)}</span></div><div class="rq-t rq-s" aria-hidden="true" data-layout-allow-occlusion>${esc(p.texte)}<span>${esc(p.accent)}</span></div></div>`,
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.rq'), shine = r.querySelector('.rq-s'), acc = r.querySelector('.rq-t .gv-a'), D = span(r, tl, 4);
    const d = Math.min(M.dur, D / 3), sw = Math.max(.3, +p.balayage || 1.2), pause = Math.max(0, +p.pause);
    box.style.setProperty('--rqc', fondClair() ? 'color-mix(in srgb,var(--accent) 85%,#fff)' : 'rgba(255,255,255,.95)');
    tl.fromTo(box, { y: 10, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: d, ease: M.easeIn }, 0)
      .fromTo(box, { scale: 1 }, { scale: 1 + Math.min(.06, .012 * D), duration: D - d, ease: 'none' }, 0);   // push-in 1,2 %/s, au plus 6 %
    // Reflets : le premier part quand la phrase est posée, les suivants après chaque pause, jamais pendant la sortie
    for (let at = d * .8; at + sw <= D - d + .05; at += sw + pause) {
      tl.fromTo(shine, { backgroundPosition: '130% 0' }, { backgroundPosition: '-30% 0', duration: sw, ease: 'power2.inOut', immediateRender: false }, at)
        .fromTo(acc, { filter: 'brightness(1)' }, { filter: 'brightness(1.45)', duration: sw / 2, ease: 'power2.inOut', yoyo: true, repeat: 1, immediateRender: false }, at + sw * .25);
    }
    // Entre deux reflets, le mot clé garde un halo d'accent qui respire (6 ± 5 px, souffles de 2,3 et 1,3 s) : le plan n'est jamais figé
    vie(tl, D, (t, e) => { acc.style.textShadow = `0 0 ${((6 + 3 * Math.sin(2 * Math.PI * t / 2.3) + 2 * Math.sin(2 * Math.PI * t / 1.3 + 1)) * e).toFixed(2)}px color-mix(in srgb,var(--accent) 70%,transparent)`; }, { M });
    tl.to(box, { y: -8, opacity: 0, duration: d, ease: M.easeOut }, D - d);
  },
}));
