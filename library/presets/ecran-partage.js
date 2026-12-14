// Écran partagé : le plein écran se divise. Le plan du dessous (face cam) glisse dans la moitié basse, un panneau de motion entre en haut ; puis tout revient.
// Caméra : agit sur les plans (.clip) posés sous ce preset ; le panneau du haut et le filet lumineux sont ses seules images.
// Entrée : attente de 0,5 s au plus ; en 0,8 s sur la courbe de marque cubic-bezier(.87,0,.13,1) le plan descend de 25 % de la hauteur et est rogné
// (25 % en haut et en bas : le sujet reste centré dans la moitié basse, sans déformation), le panneau descend du haut (−100 % → 0), le filet s'étire (0 → 100 %).
// Vie : le contenu du panneau (titre, ligne, points) entre en cascade (M.dur, M.stagger), le plan avance de 4 % pendant la tenue. Sortie : le trajet inverse en 0,8 s.
MotionLib.register('ecran-partage', ({ span, esc }) => { const SIG = 'cubic-bezier(.87,0,.13,1)'; return ({
  cat: 'Caméra', name: 'Écran partagé', duree: 5,
  use: 'Face cam en bas, motion, schéma ou titre en haut',
  desc: 'Moitié haute : panneau (surface, titre ≥ --titre-min, ligne ≥ --texte-min, points d\'accent) qui descend en 0,8 s sur cubic-bezier(.87,0,.13,1) ; moitié basse : le plan du dessous décalé de 25 % et rogné sans déformation, sujet centré ; filet lumineux de 2 px à la jonction ; cascade du contenu (M.dur, M.stagger), avance de 4 % pendant la tenue ; retour en 0,8 s. Agit sur les plans du dessous ; carte de démonstration si rien dessous.',
  params: { titre: 'Le *motion*', ligne: 'Ce qui s\'affiche en même temps' },
  signature: { ease: SIG, raison: 'Courbe de marque : les deux moitiés se séparent avec un départ retenu et se posent sans rebond.' },
  html: (p, esc) => `<div class="cm-demo" data-layout-allow-occlusion data-layout-allow-overlap><div class="face"></div></div><div class="sp" data-layout-allow-occlusion data-layout-allow-overlap><div class="sp-top"><i class="sp-dots"></i><div class="sp-t" data-layout-allow-occlusion data-layout-allow-overlap>${esc(p.titre).replace(/\*([^*]+)\*/g, '<span class="cm-a">$1</span>')}</div>${p.ligne ? `<div class="sp-s" data-layout-allow-occlusion data-layout-allow-overlap>${esc(p.ligne)}</div>` : ''}</div><i class="sp-line"></i></div>`,
  build(r, tl, _T, p, M) {
    const clip = r.closest('.clip'), D = span(r, tl, 5), demo = r.querySelector('.cm-demo'), top = r.querySelector('.sp-top'), line = r.querySelector('.sp-line');
    const kids = [r.querySelector('.sp-t'), r.querySelector('.sp-s')].filter(Boolean), dots = r.querySelector('.sp-dots');
    const host = clip && clip.parentElement, s = clip ? +clip.dataset.start || 0 : 0, e = s + D, ti = clip ? +clip.dataset.trackIndex || 0 : 0;
    let cibles = host ? [...host.children].filter(c => c !== clip && c.classList.contains('clip') && (+c.dataset.trackIndex || 0) < ti && (+c.dataset.start || 0) < e && (+c.dataset.start || 0) + (+c.dataset.duration || 1e9) > s) : [];
    if (!cibles.length) cibles = [demo]; else demo.style.display = 'none';
    const sig = window.CustomEase ? CustomEase.create('ml-sig', SIG.slice(13, -1)) : M.easeIn;
    const t0 = Math.min(.5, D * .12), mv = .8, tR = D - mv - .1;
    tl.set(top, { yPercent: -100 }, 0).set(line, { scaleX: 0, transformOrigin: '0 50%' }, 0)
      .fromTo(cibles, { yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)' }, { yPercent: 25, clipPath: 'inset(25% 0% 25% 0%)', duration: mv, ease: sig }, t0)
      .to(top, { yPercent: 0, duration: mv, ease: sig }, t0)
      .to(line, { scaleX: 1, duration: mv, ease: sig }, t0)
      .fromTo(kids, { opacity: 0, y: 14, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: M.dur, ease: M.easeIn, stagger: M.stagger * 2 }, t0 + mv * .6)
      .fromTo(dots, { opacity: 0 }, { opacity: 1, duration: M.dur, ease: M.easeIn }, t0 + mv * .6)
      .to(cibles, { scale: 1.04, duration: Math.max(.1, tR - t0 - mv), ease: 'none' }, t0 + mv)
      .to(kids, { opacity: 0, duration: .25, ease: M.easeOut }, tR - .05)
      .to(cibles, { yPercent: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: mv, ease: sig }, tR)
      .to(top, { yPercent: -100, duration: mv, ease: sig }, tR)
      .to(line, { scaleX: 0, transformOrigin: '100% 50%', duration: mv, ease: sig }, tR);
  },
}); });
