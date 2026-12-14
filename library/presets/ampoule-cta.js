// Ampoule + appel à l'action : une ampoule au trait s'allume, la phrase la prolonge, un bouton est cliqué, une adresse se tape.
// Entrée : le contour se trace (0,7 s, M.easeIn), le filament s'embrase (0,35 s), le verre se remplit d'un dégradé et le halo se déploie (0,5 s) ;
// cinq rayons se tracent (0,35 s, décalage 0,05 s) ; la phrase sort du flou mot par mot (M.dur, M.easeIn).
// Clic à l'instant « quand » (curseur, bouton ×0,93 en 0,09 s, deux ondes) : l'idée est validée, le halo de l'ampoule pulse (×1 → 1,25) et l'adresse se tape (0,05 s/lettre).
// Vie : les rayons clignotent doucement (opacité 0,55 → 1, périodes de 1,3 à 1,9 s, déphasés), le halo respire (période 2,4 s), push-in 1,2 %/s.
// Sortie : l'ampoule s'éteint (verre et halo, M.easeOut) et tout se fond (flou 10 px).
MotionLib.register('ampoule-cta', ({ span, vie, fr, esc, CURSOR }) => ({
  cat: 'Appels à l\'action', name: 'Ampoule + appel à l\'action', duree: 4.8,
  use: 'Conclusion qui boucle sur « l\'idée » : une ampoule allumée, une promesse, un bouton cliqué, une adresse',
  desc: 'Ampoule au trait (34 % du grand côté de large, 50 % de la largeur en 9:16) au contour tracé, filament lumineux, verre en dégradé et halo d\'accent ; cinq rayons qui clignotent doucement ; phrase de 29 px (réf. 480×270, ≥ --titre-min) mot par mot ; bouton de 17 px (≥ --texte-min) cliqué à « quand » s par un curseur (×0,93 en 0,09 s), deux ondes, halo de l\'ampoule qui pulse ×1,25 ; adresse tapée à 0,05 s/lettre ; disposition en ligne en 16:9, en colonne en 9:16 ; sortie : extinction M.easeOut.',
  params: { texte: 'Une idée, / une *vidéo*.', bouton: 'Commencer', url: 'exemple.fr', quand: 2.1 },
  html: (p, esc) => `<div class="kb"><div class="kb-in"><div class="kb-bulb"><i class="kb-halo"></i>
    <svg viewBox="-12 -14 124 154" aria-hidden="true"><defs><linearGradient id="kb-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--accent-2)"/><stop offset=".5" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent-dark)"/></linearGradient></defs>
    <path class="kb-glass" d="M36 80 C24 69 19 58 19 46 C19 28 33 14 50 14 C67 14 81 28 81 46 C81 58 76 69 64 80 Z"/>
    <path class="kb-ink" d="M36 80 C24 69 19 58 19 46 C19 28 33 14 50 14 C67 14 81 28 81 46 C81 58 76 69 64 80 Z M38 88 H62 M40 96 H60 M44 104 H56"/>
    <path class="kb-fil" d="M43 72 V58 C43 46 57 46 57 58 V72"/>
    <path class="kb-ray" d="M50 4 V-8"/><path class="kb-ray" d="M15 17 L7 9"/><path class="kb-ray" d="M85 17 L93 9"/><path class="kb-ray" d="M6 44 H-6"/><path class="kb-ray" d="M94 44 H106"/></svg></div>
    <div class="kb-col"><div class="tx-t">${fr.rich(p.texte, 'tx-a')}</div>
    <div class="kc-bw"><div class="kc-btn"><span>${esc(p.bouton)}</span><i class="kc-sh"></i></div><i class="kc-ring"></i><i class="kc-ring"></i><div class="kc-cur">${CURSOR}</div></div>
    <div class="kc-url"><span class="kc-ty"></span><span class="kc-rest">${esc(p.url)}</span></div></div></div></div>`,
  build(r, tl, _T, p, M) {
    const q = s => r.querySelector(s), root = q('.kb'), halo = q('.kb-halo'), glass = q('.kb-glass'), ink = q('.kb-ink'), fil = q('.kb-fil'), rays = r.querySelectorAll('.kb-ray');
    const btn = q('.kc-btn'), sh = q('.kc-sh'), cur = q('.kc-cur'), rings = r.querySelectorAll('.kc-ring'), col = q('.kb-col'), bulb = q('.kb-bulb');
    const ty = q('.kc-ty'), rest = q('.kc-rest'), U = String(p.url), o = { n: 0 };
    const D = span(r, tl, 4.8), B = Math.min(Math.max(1.4, +p.quand || 2.1), D - 2), dIn = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .8, D / 4);
    const words = SplitText.create(q('.tx-t'), { type: 'words' }).words, W = r.clientWidth || 480, H = r.clientHeight || 270;
    gsap.set(cur, { x: W * .16, y: H * .13, opacity: 0 });
    tl.fromTo(ink, { drawSVG: '0%' }, { drawSVG: '100%', duration: .7, ease: M.easeIn }, .05)
      .fromTo(fil, { drawSVG: '0%' }, { drawSVG: '100%', duration: .35, ease: M.easeIn }, .45)
      .fromTo(glass, { opacity: 0 }, { opacity: 1, duration: .5, ease: M.easeIn }, .7)
      .fromTo(halo, { opacity: 0 }, { opacity: 1, duration: .8, ease: M.easeIn }, .7)
      .fromTo(rays, { drawSVG: '0%' }, { drawSVG: '100%', duration: .35, ease: M.easeIn, stagger: .05 }, .85)
      .fromTo(words, { opacity: 0, filter: 'blur(10px)', y: 10 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: dIn, ease: M.easeIn, stagger: M.stagger }, .3)
      .fromTo(btn, { opacity: 0, scale: .7, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: dIn, ease: M.easeIn }, B - .85)
      .to(cur, { x: 0, y: 0, opacity: 1, duration: .5, ease: M.easeIn }, B - .5)
      .to([btn, cur], { scale: .93, duration: .09, ease: M.easeOut }, B)
      .to([btn, cur], { scale: 1, duration: .3, ease: M.easeIn }, B + .09)
      .fromTo(rings, { scale: 1, opacity: .9 }, { scale: 1.9, opacity: 0, duration: .8, ease: M.easeIn, stagger: .18, immediateRender: false }, B + .05)
      .to(bulb, { scale: 1.06, duration: .12, ease: M.easeIn }, B + .08)
      .to(bulb, { scale: 1, duration: .5, ease: M.easeIn }, B + .2)
      .to(cur, { x: W * .08, y: H * .06, opacity: 0, duration: .4, ease: M.easeOut }, B + .5)
      .fromTo(o, { n: 0 }, { n: U.length, duration: U.length * .05, ease: 'none', onUpdate: () => { const k = Math.round(o.n); ty.textContent = U.slice(0, k); rest.textContent = U.slice(k); } }, B + .6)
      .to(col, { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to([glass, halo], { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut)
      .to([ink, fil, rays], { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (t, e) => {
      gsap.set(root, { scale: 1 + Math.min(.05, .012 * t) });
      const pulse = Math.max(0, 1 - Math.abs(t - B - .15) / .35);   // l'idée est validée : le halo pulse (×1 → 1,25)
      if (t < D - dOut) gsap.set(halo, { scale: (1 + .06 * Math.sin(2 * Math.PI * t / 2.4)) * (1 + .25 * pulse) * (.6 + .4 * Math.min(1, t / .9)) });
      rays.forEach((ray, i) => { if (t > 1.2 && t < D - dOut) ray.style.opacity = (.775 + .225 * Math.sin(2 * Math.PI * t / (1.3 + .15 * i) + i * 1.7)).toFixed(3); });
      const k = Math.max(0, Math.min(1, (t - B - .1) / .3)) * e;
      btn.style.boxShadow = k ? `var(--btn-shadow), 0 0 ${((10 + 6 * Math.sin(2 * Math.PI * t / 2)) * k).toFixed(2)}px var(--glow)` : '';
    }, { M });
  },
}));
