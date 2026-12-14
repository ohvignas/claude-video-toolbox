// Onglet lumineux : un indicateur lumineux glisse d'un onglet à l'autre dans une barre de verre, l'onglet actif s'allume, un témoin en dessous suit.
// Entrée : la barre sort du flou (échelle 0,94 → 1, flou 8 → 0 px, M.dur, M.easeIn). Vie : l'indicateur saute d'onglet en onglet puis revient au premier
// (0,6 s par saut au plus, M.easeIn, léger étirement ×1,1), sa lueur respire (période 1,6 s), le témoin et le texte suivent. Sortie : la barre s'efface (0,4 s, M.easeOut).
MotionLib.register('onglet-lumineux', ({ span, vie, esc, icon }) => ({
  cat: 'Interface', name: 'Onglet lumineux', duree: 5,
  use: 'Comparer des outils, des formats, des étapes : l\'onglet actif passe de l\'un à l\'autre',
  desc: 'Barre de verre (78 cqmax, 92 % du cadre au plus) en grille de « onglets » colonnes égales (≥ --texte-min) ; indicateur à dégradé d\'accent et lueur (respiration 1,6 s) qui glisse d\'un onglet à l\'autre (0,6 s au plus, M.easeIn, étirement ×1,1), retour au premier à la fin ; texte actif blanc, autres en --muted ; témoins sous la barre ; entrée flou 8 px (M.dur), sortie 0,4 s (M.easeOut).',
  params: { onglets: 'Script,Tournage,Montage,Export' },
  html(p) {
    const E = String(p.onglets).split(',').map(s => s.trim()).filter(Boolean);
    return `<div class="ui"><div class="ot-w"><div class="ui-g ot-bar" style="--n:${E.length}"><b class="ui-on ot-ind"></b>${E.map(e => `<span class="ot-tab">${esc(e)}</span>`).join('')}</div>
      <div class="ot-dots">${E.map(() => '<i></i>').join('')}</div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), w = q('.ot-w'), ind = q('.ot-ind'), tabs = [...r.querySelectorAll('.ot-tab')], dots = [...r.querySelectorAll('.ot-dots i')], n = tabs.length;
    const dIn = Math.min(M.dur, D / 4), dOut = Math.min(.4, D / 6), t0 = dIn * .7, hop = Math.min(.6, (D - dOut - t0) / n * .7), dw = (D - dOut - t0 - hop) / n;
    const col = (i, on) => on ? '#fff' : T('--muted');
    tabs.forEach((t, j) => gsap.set(t, { color: col(j, j === 0) }));
    dots.forEach((d, j) => gsap.set(d, { opacity: j === 0 ? 1 : .3, scale: j === 0 ? 1.4 : 1 }));
    tl.fromTo(w, { opacity: 0, scale: .94, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0);
    for (let i = 1; i <= n; i++) {
      const to = i % n, from = (i - 1) % n, at = t0 + (i - 1) * dw + dw * .45;
      tl.fromTo(ind, { xPercent: from * 100 }, { xPercent: to * 100, duration: hop, ease: M.easeIn, immediateRender: !(i - 1) }, at)
        .fromTo(ind, { scaleX: 1 }, { keyframes: [{ scaleX: 1.1, duration: hop * .35, ease: M.easeIn }, { scaleX: 1, duration: hop * .65, ease: M.easeOut }], immediateRender: false }, at);
      tabs.forEach((t, j) => { if (j === to || j === from) tl.fromTo(t, { color: col(j, j === from) }, { color: col(j, j === to), duration: hop * .6, ease: M.easeIn, immediateRender: false }, at + hop * .15); });
      dots.forEach((d, j) => { if (j === to || j === from) tl.fromTo(d, { opacity: j === from ? 1 : .3, scale: j === from ? 1.4 : 1 }, { opacity: j === to ? 1 : .3, scale: j === to ? 1.4 : 1, duration: hop * .6, ease: M.easeIn, immediateRender: false }, at + hop * .15); });
    }
    tl.to(w, { opacity: 0, y: -4, filter: 'blur(6px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => { ind.style.boxShadow = `0 0 ${(8 + Math.sin(s * 3.9) * 3 * e).toFixed(2)}px var(--glow), inset 0 1px 0 rgba(255,255,255,.35)`; }, { M });
  },
}));
