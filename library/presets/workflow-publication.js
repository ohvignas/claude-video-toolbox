// Workflow puis publication : un déclencheur arrive, des agents IA le traitent à tour de rôle (carte allumée, indicateur qui tourne, coche « Fait »), puis la caméra glisse vers
// un téléphone où l'appli se construit ; le curseur clique « Publier », une onde de choc balaie le cadre et la pastille « En ligne » s'allume.
// Entrée : titre, déclencheur et agents sortent du flou (M.dur, M.easeIn). Vie : l'impulsion de lumière descend le rail d'agent en agent (0,22 s, 0,55 s d'écart au plus) ;
// à « tapp » s le workflow part à gauche (0,7 s, M.easeIn) et le téléphone arrive en rotation de 25° ; à « quand » s : clic (0,2 s), deux ondes ×5,5 (1 s), éclat, bouton → « En ligne ».
// Sortie : tout s'efface dans le flou (0,4 s, M.easeOut).
MotionLib.register('workflow-publication', ({ span, vie, esc, icon, CURSOR }) => ({
  cat: 'Interface', name: 'Workflow puis publication', duree: 7,
  use: 'Une automatisation par agents IA qui aboutit à une appli ou une vidéo publiée',
  desc: 'Temps 1 : déclencheur + agents (nom | tâche, séparés par « ; ») en cartes de verre de 62 cqmax (texte ≥ --texte-min) : la carte active s\'allume (liseré d\'accent, lueur), une impulsion descend le rail (0,22 s), l\'indicateur tourne 0,4 s puis la coche « fait » apparaît (back.out(3)). Temps 2 (« tapp » s) : le flux part à gauche en 0,7 s (M.easeIn), téléphone de 24 cqmax (32 en 9:16) qui arrive en rotateY 25° → 0, blocs qui se posent, curseur qui clique « Publier » à « quand » s (0,2 s, onde), 2 ondes de choc ×5,5 en 1 s + éclat, pastille « En ligne » allumée ; sortie flou 0,4 s (M.easeOut).',
  params: { label: 'Agents IA', declencheur: 'Nouvelle vidéo brute reçue', agents: 'Agent Montage|Coupe les silences;Agent Sous-titres|Transcrit et incruste;Agent Export|Prépare les formats', fait: 'Fait', appli: 'Studio', bouton: 'Publier', statut: 'En ligne', tapp: 2.7, quand: 4.6 },
  signature: { ease: 'back.out(3)', raison: 'La coche « Fait » claque avec un rebond net : chaque agent confirme sa tâche, comme un bouton qui se valide.' },
  html(p) {
    const AG = String(p.agents).split(';').map(a => a.split('|'));
    return `<div class="ui"><div class="wf-push"><div class="wf-flow">
        <div class="ui-ti wf-title">${esc(p.label)}</div>
        <div class="wf-card ui-g wf-trig"><span class="wf-ic">${icon('bell')}</span><span class="wf-tx"><b>${esc(p.declencheur)}</b></span></div>
        ${AG.map(([nom, tache]) => `<div class="wf-card ui-g wf-ag"><i class="wf-seg"><b></b></i><i class="wf-hl"></i><span class="wf-ic">${icon('bot')}</span><span class="wf-tx"><b>${esc(nom || '')}</b><em>${esc(tache || '')}</em></span>
          <span class="wf-st"><span class="wf-spin">${icon('loader-circle')}</span><span class="wf-ok">${icon('circle-check')}${esc(p.fait)}</span></span></div>`).join('')}
      </div>
      <i class="wf-wave"></i><i class="wf-wave"></i><i class="wf-flash"></i>
      <div class="wf-phone"><div class="wf-screen">
        <div class="wf-chip"><i></i>${esc(p.statut)}</div>
        <div class="wf-b ui-on wf-bar">${esc(p.appli)}</div><i class="wf-b wf-img"></i>
        <div class="wf-grid">${Array.from({ length: 8 }, (_, i) => `<i class="wf-b wf-c${i === 5 ? ' on' : ''}"></i>`).join('')}</div>
        <i class="ui-sheen wf-sh"></i></div>
        <div class="wf-pubw"><div class="ui-btn wf-pub"><span class="wf-p1">${esc(p.bouton)}</span><span class="wf-p2">${esc(p.statut)}</span></div><i class="ui-ring wf-r1"></i><i class="ui-ring wf-r2"></i></div>
        <i class="wf-isl"></i><div class="wf-cur">${CURSOR}</div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), qa = s => [...r.querySelectorAll(s)], D = span(r, tl, 7), ags = qa('.wf-ag'), n = ags.length, flow = q('.wf-flow'), phone = q('.wf-phone');
    const dIn = Math.min(M.dur, D / 6), dOut = Math.min(.4, D / 8), A = Math.min(+p.tapp || 2.7, D * .45), L = Math.max(A + 1.6, Math.min(+p.quand || 4.6, D - dOut - 1.3));
    const step = Math.min(.55, (A - .9) / Math.max(1, n)), ax = q('.wf-trig');
    gsap.set(phone, { opacity: 0 });
    tl.fromTo(q('.wf-title'), { opacity: 0, filter: 'blur(8px)', y: 6 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(ax, { opacity: 0, y: -10, scale: .92, filter: 'blur(8px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .1)
      .fromTo(q('.wf-trig .ml-ico'), { rotation: 0 }, { keyframes: [{ rotation: -18, duration: .08 }, { rotation: 14, duration: .08 }, { rotation: -8, duration: .08 }, { rotation: 0, duration: .08 }], transformOrigin: '50% 10%', ease: 'none' }, .45)
      .fromTo(ags, { opacity: 0, x: 12, filter: 'blur(8px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn, stagger: .07 }, .25);
    ags.forEach((a, i) => {
      const t = .6 + i * step;
      tl.fromTo(a.querySelector('.wf-seg b'), { yPercent: -110 }, { yPercent: 110, duration: .22, ease: M.easeIn }, t - .22)
        .fromTo(a.querySelector('.wf-hl'), { opacity: 0 }, { opacity: 1, duration: .2, ease: M.easeIn }, t)
        .fromTo(a.querySelector('.wf-spin'), { opacity: 0 }, { opacity: 1, duration: .1, ease: 'none' }, t)
        .fromTo(a.querySelector('.wf-spin .ml-ico'), { rotation: 0 }, { rotation: 540, duration: .4, ease: 'none' }, t)
        .to(a.querySelector('.wf-spin'), { opacity: 0, duration: .08, ease: 'none' }, t + .38)
        .fromTo(a.querySelector('.wf-ok'), { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(3)' }, t + .4)
        .to(a.querySelector('.wf-hl'), { opacity: 0, duration: .3, ease: M.easeOut }, t + .55);
    });
    // Temps 2 : le flux part, le téléphone arrive, les blocs se posent
    tl.to(flow, { x: -60, opacity: 0, filter: 'blur(10px)', duration: .7, ease: M.easeIn }, A - .2)
      .fromTo(phone, { x: 60, opacity: 0, filter: 'blur(10px)', rotationY: -25 }, { x: 0, opacity: 1, filter: 'blur(0px)', rotationY: 0, duration: .8, ease: M.easeIn, immediateRender: false }, A - .15)
      .fromTo(qa('.wf-b'), { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(3)', stagger: .04 }, A + .45)
      .fromTo(q('.wf-cur'), { x: 24, y: 30, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: .45, ease: M.easeIn }, L - .55)
      .fromTo(q('.wf-pub'), { scale: 1 }, { keyframes: [{ scale: .9, duration: .1, ease: M.easeOut }, { scale: 1, duration: .2, ease: M.easeIn }] }, L - .1)
      .fromTo(q('.wf-r1'), { scale: .6, opacity: .9 }, { scale: 1.8, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, L)
      .fromTo(q('.wf-r2'), { scale: .6, opacity: .9 }, { scale: 1.8, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, L + .2)
      .to(q('.wf-cur'), { x: 18, y: 22, opacity: 0, duration: .4, ease: M.easeOut }, L + .25)
      .to(q('.wf-p1'), { yPercent: -130, opacity: 0, duration: .3, ease: M.easeOut }, L)
      .fromTo(q('.wf-p2'), { yPercent: 130, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: M.easeIn }, L + .12)
      .fromTo(q('.wf-chip'), { opacity: .4 }, { opacity: 1, duration: .3, ease: M.easeIn }, L)
      .fromTo(q('.wf-chip i'), { backgroundColor: T('--muted'), boxShadow: '0 0 0 rgba(0,0,0,0)' }, { backgroundColor: T('--success'), boxShadow: `0 0 8px ${T('--success')}`, duration: .3, ease: M.easeIn }, L)
      .fromTo(qa('.wf-wave'), { scale: .2, opacity: 0 }, { keyframes: [{ opacity: 1, duration: .08, ease: 'none' }, { opacity: 0, duration: .9, ease: M.easeIn }], scale: 5.5, duration: .98, stagger: .14, immediateRender: false }, L - .02)
      .fromTo(q('.wf-flash'), { scale: .4, opacity: 0 }, { keyframes: [{ opacity: .85, scale: 1.4, duration: .15, ease: M.easeIn }, { opacity: 0, scale: 2.2, duration: .7, ease: M.easeOut }], immediateRender: false }, L - .02)
      .fromTo(q('.wf-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, L + .2)
      .to(q('.wf-push'), { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => { gsap.set(q('.wf-push'), { scale: 1 + .03 * Math.min(1, s / D) * e }); gsap.set(phone, { y: Math.sin(s * 1.7) * 1.2 * e }); }, { M });
  },
}));
