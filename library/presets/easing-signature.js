// Easing signature : recadrage sur le plan en dessous, de la vue large vers un point de focale puis retour, sur la courbe de marque
// cubic-bezier(.87,0,.13,1) (départ retenu, accélération, arrivée douce). Une fiche de la courbe avec un point qui la suit montre le réglage.
// Caméra : agit sur les plans (.clip) posés sous ce preset ; la fiche de la courbe est sa seule image (`courbe` = non pour la masquer).
// Entrée : attente de 0,5 s au plus, puis ×1,6 (×1,35 en 9:16) vers (30 %, 40 %) en 0,9 s sur la courbe de marque. Vie : tenue avec avance de 6 %.
// Sortie : retour à la vue large en 0,9 s sur la même courbe ; la fiche entre et sort en fondu (M.dur, M.easeOut).
MotionLib.register('easing-signature', ({ span }) => { const SIG = 'cubic-bezier(.87,0,.13,1)'; return ({
  cat: 'Caméra', name: 'Easing signature', duree: 5,
  use: 'Référence de tous les recadrages : vue large → détail → retour',
  desc: 'Recadrage ×1,6 (×1,35 en 9:16 ; `zoom` pour le forcer) vers le point (30 %, 40 %) (`x`, `y`) en 0,9 s sur cubic-bezier(.87,0,.13,1), tenue avec avance de 6 %, retour en 0,9 s ; fiche de la courbe (carré 17 % de la largeur, 30 % en 9:16) dans le coin `coin` (haut-gauche par défaut, loin du sujet recadré : haut-droite, bas-gauche, bas-droite) avec un point qui la parcourt et ses quatre valeurs. Agit sur les plans du dessous ; carte de démonstration si rien dessous.',
  params: { zoom: 0, x: 30, y: 40, courbe: true, coin: 'haut-gauche' },
  signature: { ease: SIG, raison: 'La courbe de marque : tous les recadrages du film partent et arrivent de la même façon.' },
  html: (p, esc) => `<div class="cm-demo" data-layout-allow-occlusion data-layout-allow-overlap><div class="cm-d-t">Vue <b>large</b></div></div>${p.courbe ? `<div class="cmw" data-layout-allow-occlusion data-layout-allow-overlap><div class="es es-${esc(p.coin)}" data-layout-allow-occlusion data-layout-allow-overlap><svg viewBox="0 0 100 100" aria-hidden="true"><path class="es-g" d="M0 100H100M0 0V100"/><path class="es-c" d=""/><circle class="es-d" r="3.4" cx="0" cy="100"/></svg><div class="es-f" data-layout-allow-occlusion data-layout-allow-overlap>(.87, 0, .13, 1)</div></div></div>` : ''}`,
  build(r, tl, _T, p, M) {
    const clip = r.closest('.clip'), D = span(r, tl, 5), demo = r.querySelector('.cm-demo'), fiche = r.querySelector('.es');
    const host = clip && clip.parentElement, s = clip ? +clip.dataset.start || 0 : 0, e = s + D, ti = clip ? +clip.dataset.trackIndex || 0 : 0;
    let cibles = host ? [...host.children].filter(c => c !== clip && c.classList.contains('clip') && (+c.dataset.trackIndex || 0) < ti && (+c.dataset.start || 0) < e && (+c.dataset.start || 0) + (+c.dataset.duration || 1e9) > s) : [];
    if (!cibles.length) cibles = [demo]; else demo.style.display = 'none';
    const sig = window.CustomEase ? CustomEase.create('ml-sig', SIG.slice(13, -1)) : M.easeIn, f = gsap.parseEase(sig);
    const mv = .9, t0 = Math.min(.5, D * .1), tR = D - mv - .1, z = +p.zoom || (r.clientWidth < r.clientHeight ? 1.35 : 1.6), o = { u: 0 };
    tl.fromTo(cibles, { scale: 1, transformOrigin: `${+p.x}% ${+p.y}%` }, { scale: z, duration: mv, ease: sig }, t0)
      .to(cibles, { scale: z * 1.06, duration: Math.max(.1, tR - t0 - mv), ease: 'none' }, t0 + mv)
      .to(cibles, { scale: 1, duration: mv, ease: sig }, tR);
    if (fiche) {
      const c = fiche.querySelector('.es-c'), dot = fiche.querySelector('.es-d');
      c.setAttribute('d', 'M' + Array.from({ length: 41 }, (_, i) => `${(i * 2.5).toFixed(1)} ${(100 - 100 * f(i / 40)).toFixed(2)}`).join('L'));
      const place = u => { dot.setAttribute('cx', (100 * u).toFixed(2)); dot.setAttribute('cy', (100 - 100 * f(u)).toFixed(2)); };
      place(0);
      tl.fromTo(fiche, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: M.dur, ease: M.easeIn }, 0)
        .fromTo(o, { u: 0 }, { u: 1, duration: mv, ease: 'none', onUpdate: () => place(o.u) }, t0)
        .fromTo(o, { u: 0 }, { u: 1, duration: mv, ease: 'none', onUpdate: () => place(o.u) }, tR)
        .to(fiche, { opacity: 0, duration: Math.min(.4, D / 8), ease: M.easeOut }, D - Math.min(.4, D / 8));
    }
  },
}); });
