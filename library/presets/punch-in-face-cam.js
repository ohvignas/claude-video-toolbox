// Punch-in face cam : recadrage sec sur le plan en dessous pour insister sur une phrase, avec une légère secousse à l'impact et une légende.
// Caméra : agit sur les plans (.clip) posés sous ce preset, pendant son clip ; la légende et le flash d'impact sont ses seules images.
// Seul (rien dessous) : il recadre une carte de démonstration.
// Entrée : attente de 0,6 s au plus, puis zoom ×1,35 en 0,3 s sur la courbe de marque cubic-bezier(.87,0,.13,1) autour du point de focale
// (50 % de la largeur, 38 % de la hauteur : un visage) ; à l'impact, secousse amortie (±0,3 % en x, ±0,3° en rotation, plus forte si le style amortit peu, 0,3 s)
// et flash blanc de 18 % qui retombe en 0,15 s ; légende qui monte de 20 px et se précise (M.dur, M.easeIn). Vie : le cadre continue d'avancer de 3 % pendant la tenue.
// Sortie : retour à ×1 en 0,5 s sur la courbe de marque, légende effacée (M.easeOut).
MotionLib.register('punch-in-face-cam', ({ span, esc }) => { const SIG = 'cubic-bezier(.87,0,.13,1)'; return ({
  cat: 'Caméra', name: 'Punch-in face cam', duree: 3.6,
  use: 'Insister sur un mot ou une phrase d\'une face cam',
  desc: 'Recadrage sec ×1,35 (`zoom`) en 0,3 s sur cubic-bezier(.87,0,.13,1) autour d\'un visage (`focale` = 38 % depuis le haut), secousse amortie ±0,3 % / ±0,3° (0,3 s) et flash 18 % à l\'impact, légende (corps ≥ --texte-min, mot clé en accent clair, entre * *) qui monte de 20 px (M.dur), tenue avec avance de 3 %, retour en 0,5 s. Agit sur les plans du dessous ; carte de démonstration si rien dessous.',
  params: { legende: 'C\'est *ça* le secret', zoom: 1.35, focale: 38, attente: .6 },
  signature: { ease: SIG, raison: 'Courbe de marque : départ retenu, accélération franche, arrivée douce. Un recadrage qui claque sans rebondir.' },
  html: (p, esc) => `<div class="cm-demo" data-layout-allow-occlusion data-layout-allow-overlap><div class="face"></div></div><div class="cmw" data-layout-allow-occlusion data-layout-allow-overlap><i class="cm-flash"></i><div class="cm-cap" data-layout-allow-occlusion data-layout-allow-overlap>${esc(p.legende).replace(/\*([^*]+)\*/g, '<span class="cm-a">$1</span>')}</div></div>`,
  build(r, tl, _T, p, M) {
    const clip = r.closest('.clip'), D = span(r, tl, 3.6), demo = r.querySelector('.cm-demo'), cap = r.querySelector('.cm-cap'), flash = r.querySelector('.cm-flash');
    const host = clip && clip.parentElement, s = clip ? +clip.dataset.start || 0 : 0, e = s + D, ti = clip ? +clip.dataset.trackIndex || 0 : 0;
    let cibles = host ? [...host.children].filter(c => c !== clip && c.classList.contains('clip') && (+c.dataset.trackIndex || 0) < ti && (+c.dataset.start || 0) < e && (+c.dataset.start || 0) + (+c.dataset.duration || 1e9) > s) : [];
    if (!cibles.length) cibles = [demo]; else demo.style.display = 'none';
    const sig = window.CustomEase ? CustomEase.create('ml-sig', SIG.slice(13, -1)) : M.easeIn;
    const z = +p.zoom || 1.35, t0 = Math.min(+p.attente, D * .2), ret = Math.min(.5, D / 6), tR = D - ret - .05, amp = .3 + (1 - M.amort) * 1.2;
    tl.set(cibles, { transformOrigin: `50% ${+p.focale}%` }, 0)
      .fromTo(cibles, { scale: 1 }, { scale: z, duration: .3, ease: sig }, t0)
      .fromTo(cibles, { xPercent: 0, rotation: 0 }, { keyframes: [{ xPercent: amp, rotation: amp, duration: .06 }, { xPercent: -amp * .7, rotation: -amp * .6, duration: .07 }, { xPercent: amp * .35, rotation: amp * .3, duration: .08 }, { xPercent: 0, rotation: 0, duration: .09 }] }, t0 + .3)
      .to(cibles, { scale: z * 1.03, duration: Math.max(.1, tR - t0 - .3), ease: 'none' }, t0 + .3)
      .to(cibles, { scale: 1, duration: ret, ease: sig }, tR)
      .fromTo(flash, { opacity: .18 }, { opacity: 0, duration: .15, ease: M.easeOut }, t0 + .3)
      .fromTo(cap, { opacity: 0, y: 20, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: M.dur, ease: M.easeIn }, t0 + .3)
      .to(cap, { opacity: 0, filter: 'blur(6px)', duration: ret, ease: M.easeOut }, tR);
  },
}); });
