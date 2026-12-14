// Barre d'onglets + zoom caméra : des pastilles d'onglets apparaissent une à une, la caméra zoome ×2,3 sur l'une d'elles avec un flou de mouvement ; elle s'allume, les autres s'estompent.
// Entrée : chaque pastille pousse avec rebond (back.out(2), 0,3 s d'écart). Vie : flottement individuel ±1,2 px ; zoom ×2,3 de 0,8 s (M.easeIn) avec flou de mouvement 0 → 8 → 0 px,
// la pastille choisie passe à l'accent et reçoit une coche, les autres tombent à 25 %. Sortie : retour de caméra à ×1 en s'effaçant (0,5 s, M.easeOut).
MotionLib.register('barre-d-onglets-zoom-camera', ({ span, vie, esc, icon }) => ({
  cat: 'Interface', name: 'Barre d\'onglets + zoom caméra', duree: 5,
  use: 'Mettre une option en avant parmi plusieurs (format, plateforme, offre)',
  desc: 'Pastilles de verre (texte 3,8 cqmax, ≥ --texte-min ; retour à la ligne en 9:16) qui poussent avec rebond (back.out(2), 0,3 s d\'écart) ; la caméra zoome ×2,3 sur la pastille « choix » (0,8 s, M.easeIn, centrage calculé) avec flou de mouvement 0 → 8 → 0 px ; la pastille passe à l\'accent (dégradé, coche), les autres à 25 % ; flottement ±1,2 px ; sortie : caméra à ×1 + fondu (0,5 s, M.easeOut).',
  params: { onglets: 'Shorts,Reels,Stories,TikTok', choix: 'Reels' },
  signature: { ease: 'back.out(2)', raison: 'Chaque pastille se pose avec un petit rebond, comme un bouton qui apparaît : la barre se remplit avec du ressort.' },
  html(p) {
    const E = String(p.onglets).split(',').map(s => s.trim()).filter(Boolean), hit = Math.max(0, E.indexOf(String(p.choix).trim()));
    return `<div class="ui"><div class="zc-cam"><div class="zc-pills">${E.map((e, i) => `<span class="zc-p${i === hit ? ' hit' : ''}"><i class="ui-on zc-fill"></i><span class="zc-t">${esc(e)}</span>${i === hit ? `<span class="zc-ok">${icon('check')}</span>` : ''}</span>`).join('')}</div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), cam = q('.zc-cam'), box = q('.zc-pills'), ps = [...r.querySelectorAll('.zc-p')], hit = q('.hit'), S = 2.3;
    const dOut = Math.min(.5, D / 5), tZ = Math.min(.3 * ps.length + .5, D * .35), zd = .8;
    const cx = () => box.offsetLeft + hit.offsetLeft + hit.offsetWidth / 2 - cam.clientWidth / 2, cy = () => box.offsetTop + hit.offsetTop + hit.offsetHeight / 2 - cam.clientHeight / 2;
    gsap.set(q('.zc-ok'), { scale: 0 });
    tl.fromTo(ps, { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)', stagger: .3 }, 0)
      .fromTo(cam, { scale: 1, x: 0, y: 0 }, { scale: S, x: () => -cx() * S, y: () => -cy() * S, duration: zd, ease: M.easeIn, immediateRender: false }, tZ)
      .fromTo(cam, { filter: 'blur(0px)' }, { filter: 'blur(8px)', duration: zd * .35, ease: M.easeIn, immediateRender: false }, tZ)
      .to(cam, { filter: 'blur(0px)', duration: zd * .65, ease: M.easeOut }, tZ + zd * .35)
      .fromTo(q('.hit .zc-fill'), { opacity: 0 }, { opacity: 1, duration: .3, ease: M.easeIn }, tZ + zd * .5)
      .fromTo(q('.hit .zc-t'), { color: T('--text') }, { color: '#fff', duration: .3, ease: M.easeIn }, tZ + zd * .5)
      .fromTo(q('.zc-ok'), { scale: 0 }, { scale: 1, duration: .4, ease: 'back.out(2)' }, tZ + zd * .8)
      .to(ps.filter(x => x !== hit), { opacity: .25, duration: .3, ease: M.easeIn }, tZ + zd * .5)
      .to(cam, { scale: 1, x: 0, y: 0, opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => ps.forEach((x, i) => gsap.set(x, { y: Math.sin(s * 1.9 + i * 1.7) * 1.2 * e })), { M });
  },
}));
