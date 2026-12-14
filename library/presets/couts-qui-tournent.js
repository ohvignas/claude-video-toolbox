// Coûts qui tournent : des lignes d'abonnements arrivent, chacune avec une jauge et un montant qui monte en continu ; un total en bas additionne le tout.
// Entrée : les lignes montent de 8 px en sortant du flou (M.dur, M.easeIn, 0,2 s d'écart). Vie : chaque montant monte de 0 à sa valeur en 2,2 s au plus (60 % linéaire + 40 % M.easeIn), sa jauge
// s'allonge à la même cadence (longueur ∝ montant), le total suit la somme ; léger souffle de la jauge (±1 %). Sortie : tout s'efface (0,35 s, M.easeOut).
MotionLib.register('couts-qui-tournent', ({ span, vie, esc }) => ({
  cat: 'Données', name: 'Coûts qui tournent', duree: 5,
  use: 'Comparer des abonnements, un budget, ce que coûte chaque outil',
  desc: 'Lignes de 56 cqmax (88 % du cadre) : nom (≥ --texte-min), montant à chiffres tabulaires et séparateur français qui monte de 0 à sa valeur en 2,2 s au plus (60 % linéaire, 40 % M.easeIn), jauge d\'accent proportionnelle au plus grand montant ; ligne de total en verre qui additionne ; entrée 8 px + flou (M.dur, 0,2 s d\'écart) ; sortie 0,35 s (M.easeOut).',
  params: { noms: 'Montage,Musique,Stockage', montants: '348,192,240', devise: '€', suffixe: '/an', total: 'Total' },
  html(p) {
    const N = String(p.noms).split(',').map(s => s.trim()), A = String(p.montants).split(',').map(s => +s || 0);
    return `<div class="ui"><div class="co-fl"><div class="co-rows">${N.map(n => `<div class="co-row"><div class="co-top"><span class="co-n">${esc(n)}</span><span class="ui-ti ui-num co-tag">0</span></div><div class="co-bar"><i class="ui-on"></i></div></div>`).join('')}</div>
      <div class="ui-g co-total"><span class="co-n">${esc(p.total)}</span><b class="ui-ti ui-num co-tot">0</b></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), rows = [...r.querySelectorAll('.co-row')], tags = [...r.querySelectorAll('.co-tag')], bars = [...r.querySelectorAll('.co-bar i')];
    const A = String(p.montants).split(',').map(s => +s || 0), mx = Math.max(1, ...A), sum = A.reduce((a, b) => a + b, 0), eIn = gsap.parseEase(M.easeIn);
    const dIn = Math.min(M.dur, D / 5), dOut = Math.min(.35, D / 8), dc = Math.min(2.2, D * .5), t0 = dIn * .6, o = { k: 0 };
    const nf = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.devise + p.suffixe;
    const draw = (k, i) => { const m = .6 * k + .4 * eIn(k); tags[i].textContent = nf(A[i] * m); bars[i].style.transform = `scaleX(${(A[i] / mx * m).toFixed(4)})`; };
    rows.forEach((_, i) => draw(0, i)); q('.co-tot').textContent = nf(0);
    tl.fromTo(rows, { opacity: 0, y: 8, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn, stagger: .2 }, 0)
      .fromTo(q('.co-total'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: dIn, ease: M.easeIn }, rows.length * .2)
      .fromTo(o, { k: 0 }, { k: 1, duration: dc, ease: 'none', onUpdate: () => { rows.forEach((_, i) => draw(o.k, i)); q('.co-tot').textContent = nf(sum * (.6 * o.k + .4 * eIn(o.k))); } }, t0)
      .to(q('.co-fl'), { opacity: 0, y: -4, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => { gsap.set(q('.co-fl'), { scale: 1 + .02 * Math.min(1, s / D) * e }); }, { M });
  },
}));
