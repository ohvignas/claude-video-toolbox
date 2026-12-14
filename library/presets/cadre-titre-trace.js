// Cadre de titre tracé : un trait lumineux arrive du coin bas gauche du cadre et dessine un cadre arrondi autour du titre ;
// une pastille se déroule, le titre sort du flou mot par mot, des traits d'impact jaillissent des coins quand le cadre se ferme.
// Entrée : tracé du cadre (power2.inOut, 0,9 s au plus) ; pastille déroulée de gauche à droite (M.dur, M.easeIn) ; mots du titre flou 12 → 0 px,
// ×1,15 → 1 (M.dur, M.easeIn, décalage M.stagger + 0,01 s) ; six traits d'impact de 0,35 em aux coins (0,25 s, M.easeIn), puis effacés.
// Vie : le halo d'accent derrière grandit et respire (×0,7 → 1,1), la lueur du trait bat (période 1,6 s), push-in 1,5 %/s (au plus 5 %).
// Sortie : le trait se rembobine vers le titre, la pastille et le titre se floutent (10 px) et s'effacent (M.easeOut).
// Le cadre est mesuré à chaque image autour du bloc titre : il suit le retour à la ligne en 9:16.
MotionLib.register('cadre-titre-trace', ({ span, vie, fr, esc }) => ({
  cat: 'Texte & titres', name: 'Cadre de titre tracé', duree: 3.5,
  use: 'Titre d\'épisode, de chapitre ou de produit présenté comme un événement',
  desc: 'Trait lumineux en dégradé d\'accent qui part du coin bas gauche et dessine un cadre arrondi (rayon 0,45 em) autour d\'une pastille (≥ --texte-min) et d\'un titre de 34 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) ; tracé power2.inOut (≤ 0,9 s) ; pastille déroulée et mots sortant d\'un flou de 12 px (M.dur, M.easeIn) ; six traits d\'impact aux coins ; halo qui respire, push-in 1,5 %/s ; sortie : trait rembobiné, flou 10 px (M.easeOut).',
  params: { badge: 'ÉPISODE 12', titre: 'Le guide du *montage*' },
  signature: { ease: 'power2.inOut', raison: 'Un trait tracé à la main part doucement, file, puis ralentit pour fermer le cadre avec précision.' },
  html: p => (fr.defs(), `<div class="tx"><i class="ct-halo"></i>
    <svg class="tx-svg" aria-hidden="true"><path class="fr-trait ct-c" d=""/>${'<path class="fr-trait ct-k" d=""/>'.repeat(6)}</svg>
    <div class="tx-col ct"><div class="ct-pill">${esc(p.badge)}</div><div class="tx-t ct-t">${fr.rich(p.titre, 'tx-a')}</div></div></div>`),
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), blk = r.querySelector('.ct'), path = r.querySelector('.ct-c'), ticks = [...r.querySelectorAll('.ct-k')];
    const pill = r.querySelector('.ct-pill'), title = r.querySelector('.ct-t'), halo = r.querySelector('.ct-halo'), D = span(r, tl, 3.5);
    const words = SplitText.create(title, { type: 'words' }).words, E = gsap.parseEase('power2.inOut'), eIn = gsap.parseEase(M.easeIn), eOut = gsap.parseEase(M.easeOut);
    const draw = Math.min(.9, D / 4), d = Math.min(M.dur, D / 4), dOut = Math.min(.45, D / 6), st = Math.min(M.stagger + .01, D * .15 / Math.max(1, words.length));
    const seg = (el, a, b, L) => { el.style.strokeDasharray = `${Math.max(0, b - a).toFixed(2)} ${(L + 10).toFixed(2)}`; el.style.strokeDashoffset = (-a).toFixed(2); };
    tl.fromTo(pill, { clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0% 0 0 round 99px)', duration: d, ease: M.easeIn }, draw * .35)
      .fromTo(words, { opacity: 0, filter: 'blur(12px)', scale: 1.15 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: d, ease: M.easeIn, stagger: st }, draw * .5)
      .fromTo(halo, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1.1, duration: D - draw, ease: 'none' }, draw * .6)
      .to([pill, title], { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(halo, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, s => {
      // Cadre autour du bloc (mesuré : police et retour à la ligne peuvent changer), départ hors cadre en bas à gauche
      const W = box.clientWidth, H = box.clientHeight, fs = parseFloat(getComputedStyle(title).fontSize) || 34, rad = .45 * fs;
      const x0 = blk.offsetLeft, y0 = blk.offsetTop, x1 = x0 + blk.offsetWidth, y1 = y0 + blk.offsetHeight;
      const sx = Math.max(4, x0 - .14 * W), f = n => n.toFixed(1);
      path.setAttribute('d', `M${f(sx)} ${f(H + 4)} C${f(sx + .02 * W)} ${f(y1 + .5 * (H - y1))} ${f(x0 - .02 * W)} ${f(y1)} ${f(x0 + rad)} ${f(y1)}`
        + ` L${f(x1 - rad)} ${f(y1)} Q${f(x1)} ${f(y1)} ${f(x1)} ${f(y1 - rad)} L${f(x1)} ${f(y0 + rad)} Q${f(x1)} ${f(y0)} ${f(x1 - rad)} ${f(y0)}`
        + ` L${f(x0 + rad)} ${f(y0)} Q${f(x0)} ${f(y0)} ${f(x0)} ${f(y0 + rad)} L${f(x0)} ${f(y1 - rad)} Q${f(x0)} ${f(y1)} ${f(x0 + rad)} ${f(y1)}`);
      const L = path.getTotalLength(), pin = E(Math.min(1, s / draw)), pout = eOut(Math.max(0, Math.min(1, (s - D + dOut) / dOut)));
      seg(path, L * pout * .985, L * pin, L);
      path.style.opacity = (.85 + .15 * Math.sin(2 * Math.PI * s / 1.6)).toFixed(3);
      // Traits d'impact : deux par coin (haut gauche, haut droit, bas droit), tirés vers l'extérieur à la fermeture du cadre
      const k = .35 * fs, g = .12 * fs, tk = eIn(Math.max(0, Math.min(1, (s - draw * .92) / .25))), fade = 1 - Math.max(0, Math.min(1, (s - draw * .92 - .3) / .4));
      [[x0, y0, -1, -1], [x1, y0, 1, -1], [x1, y1, 1, 1]].forEach(([cx, cy, ux, uy], i) => {
        [[ux, 0], [0, uy]].forEach(([vx, vy], j) => {
          const el = ticks[i * 2 + j], ax = cx + ux * g + vx * g * .5, ay = cy + uy * g + vy * g * .5;
          el.setAttribute('d', `M${f(ax)} ${f(ay)} L${f(ax + (vx + ux * .4) * k)} ${f(ay + (vy + uy * .4) * k)}`);
          seg(el, 0, k * 1.1 * tk, k * 1.1); el.style.opacity = tk > 0 ? fade.toFixed(3) : 0;   // trait vide : sinon le bout rond laisse un point
        });
      });
      gsap.set(box, { scale: 1 + Math.min(.05, .015 * s) });
    }, { M });
  },
}));
