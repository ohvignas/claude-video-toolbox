// Équipe en cases : « avant il fallait une équipe, aujourd'hui c'est vous ». Quatre cases de métiers s'animent une à une (courbe, code, montage, barres) sous un tampon AVANT ;
// avec l'IA le tampon change, les cases rétrécissent et tournent autour d'une étincelle, puis elles sont aspirées au centre, un flash éclate et un mot géant en dégradé prend la place.
// Entrée : croix de lumière, cases (0,4 s, M.easeIn), titre et tampon (×1,7 → 1, M.easeIn). Vie : chaque case se remplit à son instant (« temps », s) ; à « ia » s orbite
// (ellipse, 1,1 rad/s, cases ×0,5) ; à « vous » s aspiration (0,6 s, M.easeIn), flash 0,3 s, mot qui sort du flou. Sortie : tout s'efface (0,35 s, M.easeOut).
MotionLib.register('equipe-en-cases', ({ span, vie, fr, esc }) => ({
  cat: 'Interface', name: 'Équipe en cases', duree: 9,
  use: 'Raconter « avant il fallait une équipe, aujourd\'hui c\'est vous » : quatre métiers qui fusionnent en un seul mot',
  desc: 'Grille de 4 cases de verre (58 cqmax, 84 % du cadre) : à chaque instant de « temps », une case s\'anime (courbe de Bézier qui se trace, 4 lignes de code, clips sous une tête de lecture, 4 barres + flèche) avec son étiquette ; tampon « AVANT » (×1,7 → 1, M.easeIn) ; à « ia » s : tampon « AUJOURD\'HUI », étincelle d\'accent, cases ×0,5 en orbite elliptique (1,1 rad/s) ; à « vous » s : aspiration au centre (0,6 s), flash 0,3 s, mot géant (22 cqmax) en dégradé et ellipse tracée ; sortie 0,35 s (M.easeOut).',
  params: { titre: 'Hier, il fallait une *équipe*', titre2: 'Aujourd\'hui, avec l\'*IA*…', tampon: 'AVANT', tampon2: 'AUJOURD\'HUI', labels: 'Graphiste,Développeur,Monteur,Marketeur', mot: 'Vous.', temps: '1.5,2.3,3.1,3.9', ia: 5, vous: 7 },
  signature: { ease: 'back.out(1.6)', raison: 'Les éléments des vignettes (points, barres, clips) se posent avec un léger rebond, comme des pièces qu\'on place à la main.' },
  html(p) {
    const L = String(p.labels).split(',').map(s => s.trim());
    const V = [
      `<path class="ec-th" d="M12 60 L38 10 M108 14 L72 62"/><path class="ec-in ec-v" pathLength="1" d="M12 60 C38 10 72 62 108 14"/><circle class="ec-pt ec-pop" cx="12" cy="60" r="3"/><circle class="ec-pt ec-pop" cx="108" cy="14" r="3"/>`,
      `<rect class="ec-ac ec-l" x="12" y="12" width="64" height="7" rx="3.5"/><rect class="ec-in ec-l" x="22" y="26" width="52" height="7" rx="3.5"/><rect class="ec-ac ec-l" x="22" y="40" width="82" height="7" rx="3.5"/><rect class="ec-in ec-l" x="12" y="54" width="38" height="7" rx="3.5"/><rect class="ec-ac ec-caret" x="56" y="52" width="2.6" height="11"/>`,
      `<rect class="ec-th" x="8" y="14" width="104" height="44" rx="5"/><rect class="ec-ac ec-clip" x="12" y="19" width="32" height="14" rx="3"/><rect class="ec-in ec-clip" x="48" y="19" width="42" height="14" rx="3"/><rect class="ec-ac ec-clip" x="30" y="38" width="48" height="14" rx="3"/><rect class="ec-ac ec-head" x="14" y="8" width="2.4" height="56" rx="1.2"/>`,
      `<rect class="ec-ac ec-bar" x="14" y="44" width="15" height="20" rx="3"/><rect class="ec-ac ec-bar" x="36" y="34" width="15" height="30" rx="3"/><rect class="ec-ac ec-bar" x="58" y="24" width="15" height="40" rx="3"/><rect class="ec-ac ec-bar" x="80" y="10" width="15" height="54" rx="3"/><path class="ec-in ec-v" pathLength="1" d="M14 38 L40 28 L62 20 L96 6 M86 6 h10 v10"/>`,
    ];
    return `<div class="ui"><div class="ec-stage">
      <div class="ec-top"><div class="tx-t ec-t1" style="--fs:5.6cqmax;--fw:9cqw">${fr.rich(p.titre, 'tx-a')}</div><div class="tx-t ec-t2" style="--fs:5.6cqmax;--fw:9cqw">${fr.rich(p.titre2, 'tx-a')}</div></div>
      <div class="ec-grid"><i class="ui-halo ec-halo"></i><i class="ec-cx ec-cx1"></i><i class="ec-cx ec-cx2"></i>${V.map((v, i) => `<div class="ec-case"><div class="ui-g ec-bx"><svg class="ec-svg" viewBox="0 0 120 72">${v}</svg><span class="ec-lab">${esc(L[i] || '')}</span></div></div>`).join('')}
        <div class="ec-st"><span class="ec-stamp ec-s1">${esc(p.tampon)}</span><span class="ec-stamp ec-s2">${esc(p.tampon2)}</span></div>
        <svg class="ec-spark" viewBox="-30 -30 60 60"><path d="M0 -26 L5 -5 L26 0 L5 5 L0 26 L-5 5 L-26 0 L-5 -5 Z"/></svg></div>
      <svg class="ec-ring" viewBox="0 0 200 80" preserveAspectRatio="none"><ellipse pathLength="1" cx="100" cy="40" rx="94" ry="32"/></svg>
      <div class="tx-t ec-mot" style="--fs:20cqmax;--fw:34cqw">${fr.rich('*' + p.mot + '*', 'tx-a')}</div><i class="ec-flash"></i></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), qa = s => [...r.querySelectorAll(s)], D = span(r, tl, 9), st = q('.ec-stage'), grid = q('.ec-grid'), cases = qa('.ec-case');
    const dOut = Math.min(.35, D / 8), IA = Math.min(+p.ia || 5, D * .6), V = Math.max(IA + 1.4, Math.min(+p.vous || 7, D - 2)), TT = String(p.temps).split(',').map(Number);
    const draw = (el, t, d = .7) => tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, ease: M.easeIn }, t);
    const sig = gsap.parseEase(M.easeIn), cl = v => Math.max(0, Math.min(1, v));
    // Positions d'origine des cases, relatives au centre de la grille (mesure de mise en page)
    const home = () => cases.map(c => ({ x: c.offsetLeft + c.offsetWidth / 2 - grid.clientWidth / 2, y: c.offsetTop + c.offsetHeight / 2 - grid.clientHeight / 2 }));
    qa('.ec-v').forEach(e => { e.style.strokeDasharray = '1 2'; e.style.strokeDashoffset = 1; });
    gsap.set(qa('.ec-svg > :not(.ec-caret), .ec-lab'), { opacity: 0 }); gsap.set(q('.ec-spark'), { scale: 0 }); gsap.set(q('.ec-ring'), { opacity: 0 }); gsap.set(q('.ec-ring ellipse'), { strokeDasharray: '1 2', strokeDashoffset: 1 });
    // Entrée : croix, cases, titre, tampon
    tl.fromTo(q('.ec-cx1'), { scaleX: 0 }, { scaleX: 1, duration: .6, ease: M.easeIn }, 0).fromTo(q('.ec-cx2'), { scaleY: 0 }, { scaleY: 1, duration: .6, ease: M.easeIn }, .1)
      .fromTo(qa('.ec-bx'), { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.6)', stagger: .06 }, .15)
      .fromTo(q('.ec-t1'), { opacity: 0, y: 10, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .5, ease: M.easeIn }, .05)
      .fromTo(q('.ec-s1'), { opacity: 0, scale: 1.7, rotation: -14 }, { opacity: 1, scale: 1, rotation: -7, duration: .35, ease: M.easeIn }, .55)
      .fromTo(grid, { x: 0 }, { keyframes: [{ x: 2, duration: .04 }, { x: -2, duration: .04 }, { x: 1, duration: .04 }, { x: 0, duration: .04 }], ease: 'none' }, .9);
    // Chaque métier prend vie à son instant
    cases.forEach((c, i) => {
      const t = TT[i] ?? 1.5 + i * .8, svg = c.querySelector('.ec-svg'), lab = c.querySelector('.ec-lab');
      tl.fromTo([...svg.children].filter(x => !x.classList.contains('ec-caret')), { opacity: 0 }, { opacity: 1, duration: .2, ease: M.easeIn }, t)
        .fromTo(lab, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .35, ease: 'back.out(1.6)' }, t + .1);
      if (i === 0) { draw(c.querySelector('.ec-v'), t); tl.fromTo(c.querySelectorAll('.ec-pop'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .3, ease: 'back.out(1.6)', stagger: .5 }, t + .1); }
      if (i === 1) tl.fromTo(c.querySelectorAll('.ec-l'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: .22, ease: 'none', stagger: .16 }, t);
      if (i === 2) { tl.fromTo(c.querySelectorAll('.ec-clip'), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: M.easeIn, stagger: .1 }, t); tl.fromTo(c.querySelector('.ec-head'), { x: 0 }, { x: 80, duration: Math.max(.5, IA - t), ease: 'none' }, t); }
      if (i === 3) { tl.fromTo(c.querySelectorAll('.ec-bar'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .4, ease: 'back.out(1.6)', stagger: .08 }, t); draw(c.querySelector('.ec-v'), t + .25, .5); }
    });
    // Avec l'IA : tampon, titre, croix effacée, étincelle ; V : aspiration, flash, mot géant
    tl.to(q('.ec-s1'), { y: -20, rotation: -30, opacity: 0, duration: .35, ease: M.easeOut }, IA)
      .fromTo(q('.ec-s2'), { opacity: 0, scale: 1.7, rotation: 10 }, { opacity: 1, scale: 1, rotation: -5, duration: .35, ease: M.easeIn }, IA + .2)
      .to(q('.ec-t1'), { opacity: 0, filter: 'blur(10px)', duration: .3, ease: M.easeOut }, IA)
      .fromTo(q('.ec-t2'), { opacity: 0, filter: 'blur(10px)', y: 8 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: .45, ease: M.easeIn }, IA + .15)
      .to(q('.ec-cx1'), { scaleX: 0, duration: .45, ease: M.easeOut }, IA).to(q('.ec-cx2'), { scaleY: 0, duration: .45, ease: M.easeOut }, IA)
      .to(qa('.ec-lab'), { opacity: 0, duration: .25, ease: M.easeOut }, IA)
      .fromTo(q('.ec-spark'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: .6, ease: 'back.out(1.6)' }, IA + .2)
      .fromTo(q('.ec-halo'), { opacity: 0, scale: .5 }, { opacity: 1, scale: 1.15, duration: V - IA, ease: M.easeIn }, IA + .2)
      .to([q('.ec-t2'), q('.ec-s2')], { opacity: 0, filter: 'blur(10px)', duration: .3, ease: M.easeOut }, V)
      .to(q('.ec-spark'), { scale: 2.4, opacity: 0, duration: .5, ease: M.easeOut }, V + .1)
      .fromTo(q('.ec-flash'), { opacity: 0 }, { keyframes: [{ opacity: .9, duration: .15, ease: M.easeIn }, { opacity: 0, duration: .15, ease: M.easeOut }] }, V + .5)
      .fromTo(q('.ec-mot'), { opacity: 0, scale: 1.3, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .6, ease: M.easeIn }, V + .6)
      .fromTo(q('.ec-ring'), { opacity: 0 }, { opacity: 1, duration: .1, ease: 'none' }, V + .7)
      .fromTo(q('.ec-ring ellipse'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6, ease: M.easeIn }, V + .7)
      .to(st, { opacity: 0, filter: 'blur(8px)', scale: 1.04, duration: dOut, ease: M.easeOut }, D - dOut);
    // Orbite puis aspiration, pilotées par le temps (aucun état conservé)
    let H = null;
    vie(tl, D, (s, e) => {
      H = H && H.length ? H : home();
      const k = sig(cl((s - IA) / .7)), f = sig(cl((s - V) / .6)), W = grid.clientWidth, Hh = grid.clientHeight;
      cases.forEach((c, i) => {
        const a = i * Math.PI / 2 + .6 + Math.max(0, s - IA) * 1.1, ox = Math.cos(a) * W * .42, oy = Math.sin(a) * Hh * .3, h = H[i];
        let x = h.x + (ox - h.x) * k, y = h.y + (oy - h.y) * k;
        x *= 1 - f; y *= 1 - f;
        gsap.set(c, { x: x - h.x, y: y - h.y, scale: Math.max(.001, (1 - .5 * k) * (1 - f)) });
      });
      gsap.set(q('.ec-caret'), { opacity: s < (TT[1] ?? 2.3) || s > IA ? 0 : (Math.floor(s / .25) % 2 ? 0 : 1) });
    }, { M });
  },
}));
