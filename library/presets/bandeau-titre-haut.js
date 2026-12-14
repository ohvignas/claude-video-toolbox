// Bandeau titre haut : bandeau de chapitre en haut du cadre : pastille numérotée, repère, titre, durée, et un filet qui se remplit sur toute la durée du clip.
// Entrée : le bandeau s'ouvre depuis le centre (révélation par masque, M.dur × 1,2, M.easeIn) en descendant de 12 px ; la pastille se pose (×0,5 → 1) ;
// le repère et le titre montent de leur masque (M.stagger × 2) ; la durée glisse de 12 px.
// Vie : le filet de progression se remplit de 0 à 100 % à vitesse constante (linéaire), le halo de la pastille respire (3 ± 3 px, période 2,6 s).
// Sortie : le texte repart vers le haut, le bandeau se referme vers le centre en remontant de 10 px (M.easeOut).
MotionLib.register('bandeau-titre-haut', ({ span, vie, fr }) => ({
  cat: 'Bandeaux', name: 'Bandeau titre haut', duree: 4.5,
  use: 'Titre de chapitre ou de section pendant une vidéo longue, rappel du sujet, étape d\'un tutoriel',
  desc: 'Bandeau en verre en haut du cadre (90 % de large, 9 % de la hauteur du haut ; 11 % en 9:16) : pastille de 8,6 % du grand côté (dégradé du bouton) avec le numéro, repère en capitales espacées de 13 px, titre de 24 px (≥ --titre-min, deux lignes équilibrées en 9:16), durée en pastille (masquée en 9:16) ; ouverture depuis le centre M.dur × 1,2 ; filet de progression linéaire sur toute la durée du clip ; halo de la pastille qui respire ; sortie : fermeture vers le centre (M.easeOut).',
  params: { numero: '02', repere: 'Chapitre', titre: 'Le montage *automatique*', tag: '3 min' },
  html: (p, esc) => `<div class="bh"><div class="glass bh-box"><div class="bh-n">${esc(p.numero)}</div>
    <div class="bh-tx"><div class="bh-l"><span class="bh-k">${esc(p.repere)}</span></div><div class="bh-l"><span class="bh-t">${fr.rich(p.titre, 'tx-a')}</span></div></div>
    ${p.tag ? `<div class="bh-tag">${esc(p.tag)}</div>` : ''}<span class="bh-prog"><i></i></span></div></div>`,
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.bh-box'), n = r.querySelector('.bh-n'), tag = r.querySelector('.bh-tag'), prog = r.querySelector('.bh-prog i'), lines = r.querySelectorAll('.bh-l > *');
    const D = span(r, tl, 4.5), dIn = Math.min(M.dur * 1.2, D / 3), dOut = Math.min(M.dur * .8, D / 4);
    const shut = 'inset(-40% 50% -80% 50%)', open = 'inset(-40% -10% -80% -10%)';
    tl.fromTo(box, { clipPath: shut, y: -12 }, { clipPath: open, y: 0, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(n, { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: dIn * .8, ease: M.easeIn }, dIn * .2)
      .fromTo(lines, { yPercent: 115 }, { yPercent: 0, duration: dIn * .8, ease: M.easeIn, stagger: M.stagger * 2 }, dIn * .4)
      .to(lines, { yPercent: -115, duration: dOut * .7, ease: M.easeOut, stagger: M.stagger }, D - dOut)
      .to(box, { clipPath: shut, y: -10, duration: dOut, ease: M.easeOut }, D - dOut * .85);
    if (tag) tl.fromTo(tag, { x: 12, opacity: 0 }, { x: 0, opacity: 1, duration: dIn * .8, ease: M.easeIn }, dIn * .6)
      .to(tag, { opacity: 0, duration: dOut * .6, ease: M.easeOut }, D - dOut);
    const t0 = dIn * .5, t1 = D - dOut;
    vie(tl, D, (t, e) => {
      prog.style.transform = `scaleX(${Math.max(0, Math.min(1, (t - t0) / (t1 - t0))).toFixed(4)})`;
      n.style.filter = `drop-shadow(0 0 ${((3 + 3 * Math.sin(2 * Math.PI * t / 2.6)) * e).toFixed(2)}px var(--glow))`;
    }, { M });
  },
}));
