// Push-in lent : travelling avant continu sur le plan en dessous, pour qu'un plan fixe ne soit jamais figé.
// Caméra : agit sur les plans (.clip) posés sous ce preset dans la composition, pendant la durée de son clip ; il n'ajoute aucune image.
// Seul (galerie, rien dessous) : il fait avancer une carte de démonstration.
// Entrée : le mouvement part tout de suite, sans à-coup (échelle 1 → 1,15, linéaire : une vitesse constante se lit comme un vrai travelling).
// Vie : dérive latérale de 1 % de la largeur sur toute la durée, vers le côté opposé au point de focale. Sortie : le plan se termine au zoom final
// (la coupe suivante repart de 1). Pour un retour en douceur, enchaîner avec punch-in-face-cam ou easing-signature.
MotionLib.register('push-in-lent', ({ span, esc }) => ({
  cat: 'Caméra', name: 'Push-in lent', duree: 5,
  use: 'Face cam, plan fixe, titre statique : jamais un plan figé',
  desc: 'Zoom continu linéaire de 1 à 1,15 (`zoom`) sur les plans du dessous pendant tout le clip, autour du point de focale `origine` (50 % 45 % par défaut), dérive latérale de 1 % (`derive`). Rien à l\'écran à part la démonstration quand il n\'y a rien dessous. Fonctionne sur n\'importe quel plan HyperFrames de piste inférieure (vidéo, titre, fond).',
  params: { zoom: 1.15, derive: 1, origine: '50% 45%', cible: 'dessous' },
  html: (p, esc) => '<div class="cm-demo" data-layout-allow-occlusion><div class="cm-d-t">Plan <b>vivant</b></div></div>',
  build(r, tl, _T, p) {
    const clip = r.closest('.clip'), D = span(r, tl, 5), demo = r.querySelector('.cm-demo');
    const host = clip && clip.parentElement, s = clip ? +clip.dataset.start || 0 : 0, e = s + D, ti = clip ? +clip.dataset.trackIndex || 0 : 0;
    // Plans visés : les autres .clip de la composition, sur une piste plus basse (ou tous avec cible=tout), qui se recouvrent avec celui-ci
    let cibles = host ? [...host.children].filter(c => c !== clip && c.classList.contains('clip') && (p.cible === 'tout' || (+c.dataset.trackIndex || 0) < ti) && (+c.dataset.start || 0) < e && (+c.dataset.start || 0) + (+c.dataset.duration || 1e9) > s) : [];
    if (!cibles.length) cibles = [demo]; else demo.style.display = 'none';
    const z = +p.zoom || 1.15, dx = -(+p.derive || 0);
    tl.fromTo(cibles, { scale: 1, xPercent: 0, transformOrigin: String(p.origine) }, { scale: z, xPercent: dx, duration: D, ease: 'none' }, 0);
  },
}));
