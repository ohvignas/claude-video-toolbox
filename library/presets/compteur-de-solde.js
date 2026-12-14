// Compteur de solde : chaque clic sur une pastille ajoute un montant qui s'envole pendant que le solde monte ; le dernier bouton (Max) lance une longue montée, puis un badge vert résume le gain.
// Entrée : la carte monte de 10 px en sortant du flou (M.dur, M.easeIn). Vie : à chaque clic la pastille s'enfonce (×0,9, 0,14 s, back.out(2)), le montant s'envole de 36 px (0,6 s), le solde monte
// (0,6 s, M.easeIn) et la courbe s'allonge ; « Max » : montée de 1,3 s, badge de gain qui pousse (back.out(2)). Sortie : la carte s'efface (0,35 s, M.easeOut).
MotionLib.register('compteur-de-solde', ({ span, vie, esc }) => ({
  cat: 'Données', name: 'Compteur de solde', duree: 6,
  use: 'Des gains, des revenus, une cagnotte qui se remplit',
  desc: 'Carte de verre (50 cqmax, 88 % du cadre) : libellé (≥ --texte-min), solde de 9,4 cqmax (≥ --titre-min, chiffres tabulaires, séparateur français) qui monte à chaque clic (0,6 s, M.easeIn) puis jusqu\'à « montant » (1,3 s) ; courbe en dégradé qui s\'allonge avec le solde ; pastilles d\'ajout enfoncées ×0,9 (0,14 s) avec montant qui s\'envole de 36 px (0,6 s) ; badge de gain vert qui pousse (back.out(2)) ; sortie 0,35 s (M.easeOut).',
  params: { libelle: 'Revenus du mois', montant: 12480, devise: '€', ajouts: '500,1200', max: 'Max' },
  signature: { ease: 'back.out(2)', raison: 'Les pastilles et le badge réagissent comme des boutons à ressort : enfoncés puis rendus avec un petit rebond.' },
  html(p) {
    const A = String(p.ajouts).split(',').map(s => s.trim()).filter(Boolean), M0 = +p.montant || 0, nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    let c = 0; const V = [0, ...A.map(a => (c += +a || 0)), M0], W = 100, H = 24, pts = V.map((v, i) => [i / (V.length - 1) * W, H - 2 - (M0 ? v / M0 : 0) * (H - 6)]);
    const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
    return `<div class="ui"><div class="so-fl"><div class="ui-g so-card">
      <div class="so-l">${esc(p.libelle)}</div><b class="ui-ti ui-num so-num">0 ${esc(p.devise)}</b>
      <svg class="so-spark" viewBox="0 0 100 24"><path class="so-line" pathLength="1" d="${d}"/></svg>
      <div class="so-adds">${A.map(a => `<span class="so-b">+${esc(a)}</span><i class="so-fly">+${esc(a)}</i>`).join('')}<span class="so-b mx">${esc(p.max)}</span><span class="so-gain">+${nf(M0)} ${esc(p.devise)}</span></div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 6), num = q('.so-num'), line = q('.so-line'), btns = [...r.querySelectorAll('.so-b')], flies = [...r.querySelectorAll('.so-fly')], o = { v: 0 }, M0 = +p.montant || 0;
    const A = String(p.ajouts).split(',').map(s => s.trim()).filter(Boolean).map(a => +a || 0), dIn = Math.min(M.dur, D / 6), dOut = Math.min(.35, D / 8);
    const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.devise;
    let c = 0; const V = [0, ...A.map(a => (c += a)), M0];
    // Longueur normalisée de la courbe à chaque point (la polyligne a la même géométrie que dans html)
    const W = 100, H = 24, pts = V.map((v, i) => [i / (V.length - 1) * W, H - 2 - (M0 ? v / M0 : 0) * (H - 6)]);
    const seg = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), cum = seg.reduce((acc, s) => (acc.push((acc[acc.length - 1] || 0) + s / tot), acc), []);
    line.style.strokeDasharray = '1 2'; line.style.strokeDashoffset = 1; num.textContent = nf(0);
    const set = () => { num.textContent = nf(o.v); };
    tl.fromTo(q('.so-card'), { opacity: 0, y: 10, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0);
    let t = dIn + .3;
    A.forEach((a, i) => {
      tl.fromTo(btns[i], { scale: 1 }, { keyframes: [{ scale: .9, duration: .07, ease: M.easeOut }, { scale: 1, duration: .25, ease: 'back.out(2)' }] }, t)
        .fromTo(flies[i], { y: 0 }, { y: -36, duration: .6, ease: M.easeIn, immediateRender: false }, t)
        .fromTo(flies[i], { opacity: 1 }, { opacity: 0, duration: .25, ease: M.easeOut, immediateRender: false }, t + .35)
        .fromTo(o, { v: V[i] }, { v: V[i + 1], duration: .6, ease: M.easeIn, onUpdate: set, immediateRender: false }, t)
        .fromTo(line, { strokeDashoffset: 1 - (cum[i - 1] || 0) }, { strokeDashoffset: 1 - cum[i], duration: .6, ease: M.easeIn, immediateRender: !i }, t);
      t += .9;
    });
    const mx = btns[btns.length - 1], dMax = Math.min(1.3, D - dOut - t - .8);
    tl.fromTo(mx, { scale: 1 }, { keyframes: [{ scale: .9, duration: .07, ease: M.easeOut }, { scale: 1, duration: .25, ease: 'back.out(2)' }] }, t)
      .fromTo(o, { v: V[V.length - 2] }, { v: M0, duration: dMax, ease: M.easeIn, onUpdate: set, immediateRender: false }, t + .05)
      .fromTo(line, { strokeDashoffset: 1 - (cum[cum.length - 2] || 0) }, { strokeDashoffset: 0, duration: dMax, ease: M.easeIn, immediateRender: false }, t + .05)
      .fromTo(q('.so-gain'), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)' }, t + dMax * .7)
      .to(q('.so-card'), { opacity: 0, y: -6, filter: 'blur(6px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.so-fl'), { scale: 1 + .02 * Math.min(1, s / D) * e }), { M });
  },
}));
