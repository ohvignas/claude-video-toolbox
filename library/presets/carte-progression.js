// Carte de progression : une carte de verre où un nombre monte pendant que la piste se remplit d'un dégradé lumineux à tête brillante ; la phrase sort du flou sous la carte.
// Entrée : la carte monte de 6 px et se redresse (échelle 0,92 → 1, flou 10 → 0 px, M.dur × 1,2, M.easeIn). Vie : le nombre monte de 1 à « nombre » et la piste se remplit
// en 1,6 s au plus (M.easeIn), tête qui pulse (période 1,2 s), reflet qui traverse, push-in 1 → 1,03. Sortie : la carte bascule en perspective (rotateX 40°, 0,45 s, M.easeOut).
MotionLib.register('carte-progression', ({ span, vie, fr, esc }) => ({
  cat: 'Données', name: 'Carte de progression', duree: 4,
  use: 'Une durée, un parcours en étapes, un nombre qui se remplit (jours, modules, minutes d\'export)',
  desc: 'Carte de verre (52 cqmax, 88 % du cadre) : libellé (≥ --texte-min), nombre de 14 cqmax (≥ --titre-min, chiffres tabulaires, lueur d\'accent) qui monte de 1 à « nombre » en 1,6 s au plus (M.easeIn) pendant que la piste se remplit d\'un dégradé à tête brillante (pulsation 1,2 s) ; repères début / fin sous la piste ; phrase de 6,4 cqmax qui sort du flou ; reflet 1 s ; sortie rotateX 40° + flou (0,45 s, M.easeOut).',
  params: { label: 'Export', nombre: 12, unite: 'minutes', debut: 'Début', fin: 'Livraison', phrase: 'pour *tout livrer*.' },
  html: p => `<div class="ui"><div class="cg-col"><div class="cg-persp"><div class="cg-fl"><div class="ui-g cg-card">
    <div class="cg-l">${esc(p.label)}</div>
    <div class="cg-n"><b class="ui-num cg-v fr-a">1</b><span class="ui-ti cg-u">${esc(p.unite)}</span></div>
    <div class="cg-track"><i class="ui-on cg-fill"></i><i class="cg-head"></i></div>
    <div class="cg-lr"><span>${esc(p.debut)}</span><span>${esc(p.fin)}</span></div><i class="ui-sheen cg-sh"></i></div></div></div>
    <div class="tx-t cg-p" style="--fs:6.4cqmax;--fw:10cqw">${fr.rich(p.phrase, 'tx-a')}</div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), card = q('.cg-card'), v = q('.cg-v'), fill = q('.cg-fill'), head = q('.cg-head'), N = Math.max(2, Math.round(+p.nombre) || 12), o = { k: 0 };
    const dIn = Math.min(M.dur * 1.2, D / 4), dOut = Math.min(.45, D / 6), tf = Math.min(1.6, D * .4);
    v.textContent = '1';
    tl.fromTo(card, { opacity: 0, y: 6, scale: .92, filter: 'blur(10px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(o, { k: 0 }, { k: 1, duration: tf, ease: M.easeIn, onUpdate: () => { v.textContent = Math.max(1, Math.round(o.k * N)); fill.style.transform = `scaleX(${o.k})`; head.style.left = (o.k * 100) + '%'; } }, dIn * .5)
      .fromTo(q('.cg-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, dIn * .5 + tf * .6)
      .fromTo(q('.cg-p'), { opacity: 0, y: 8, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, dIn * .5 + tf * .5)
      .to(card, { rotationX: 40, y: -6, scale: .9, opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(q('.cg-p'), { opacity: 0, filter: 'blur(10px)', duration: dOut * .8, ease: M.easeOut }, D - dOut);
    fill.style.transform = 'scaleX(0)';
    vie(tl, D, (s, e) => { gsap.set(q('.cg-fl'), { scale: 1 + .03 * Math.min(1, s / D) * e }); head.style.opacity = (.8 + .2 * Math.sin(s * 5.2)).toFixed(3); }, { M });
  },
}));
