// Ticket avec levier : une carte de réglage où le curseur attrape une poignée, la fait glisser de ×1 à ×10 pendant que le montant monte, puis clique sur « Lancer ».
// Entrée : la carte sort du flou (échelle 1,08 → 1, flou 14 → 0 px, M.dur × 1,3, M.easeIn). Vie : glissement de ×1 à « levier » en 1,5 s (60 % linéaire + 40 % M.easeIn), montant et étiquette pilotés
// par la même progression, repères ×1 / ×5 / ×10 qui s'allument ; le curseur rejoint le bouton (0,5 s, M.easeIn), clic (bouton ×0,92, 0,14 s), onde, libellé → « Lancé ». Sortie : la carte grossit ×1,15 en s'effaçant (0,4 s, M.easeOut).
MotionLib.register('ticket-avec-levier', ({ span, vie, esc, icon, CURSOR }) => ({
  cat: 'Données', name: 'Ticket avec levier', duree: 6,
  use: 'Une démonstration produit avec un curseur de réglage (budget, boost, niveau)',
  desc: 'Carte de verre (46 cqmax, 88 % du cadre) : libellé, étiquette ×N, montant de 11 cqmax (≥ --titre-min) = mise × N, piste à dégradé et repères ×1 / ×5 / ×10 ; poignée tirée par un curseur de 5 u de ×1 à « levier » (1,5 s, 60 % linéaire + 40 % M.easeIn) ; le curseur rejoint le bouton (0,5 s), clic ×0,92 (0,14 s) avec onde ×1,6, libellé qui glisse vers la coche ; entrée flou 14 px (M.dur × 1,3) ; sortie ×1,15 (0,4 s, M.easeOut).',
  params: { libelle: 'Budget pub', mise: 100, levier: 10, devise: '€', bouton: 'Lancer', valide: 'Lancé' },
  html(p) {
    const lv = Math.max(2, Math.round(+p.levier) || 10), mid = Math.round(lv / 2);
    const pos = v => ((v - 1) / (lv - 1) * 100).toFixed(2);
    return `<div class="ui"><div class="tk-persp"><div class="tk-fl"><div class="ui-g tk-card">
      <div class="tk-h"><span class="tk-l">${esc(p.libelle)}</span><span class="ui-ti ui-num tk-lev">×1</span></div>
      <b class="ui-ti ui-num tk-amt">${esc(Math.round(+p.mise || 0))} ${esc(p.devise)}</b>
      <div class="tk-sl"><div class="tk-track"><i class="ui-on tk-fill"></i></div>${[1, mid, lv].map(v => `<i class="tk-tick" data-v="${v}" style="left:${pos(v)}%"></i>`).join('')}<i class="tk-hd"></i></div>
      <div class="tk-tl">${[1, mid, lv].map(v => `<span style="left:${pos(v)}%">×${v}</span>`).join('')}</div>
      <div class="tk-bw"><span class="ui-btn tk-btn"><span class="tk-b1">${esc(p.bouton)}</span><span class="tk-b2">${icon('check')}${esc(p.valide)}</span></span><i class="ui-ring tk-ring"></i></div>
      <div class="tk-cur">${CURSOR}</div><i class="ui-sheen tk-sh"></i></div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 6), card = q('.tk-card'), sl = q('.tk-sl'), hd = q('.tk-hd'), fill = q('.tk-fill'), amt = q('.tk-amt'), lev = q('.tk-lev'), cur = q('.tk-cur'), btn = q('.tk-btn');
    const LV = Math.max(2, Math.round(+p.levier) || 10), MI = +p.mise || 0, dIn = Math.min(M.dur * 1.3, D / 5), dOut = Math.min(.4, D / 8), eIn = gsap.parseEase(M.easeIn), o = { k: 0 }, o2 = { k: 0 };
    const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.devise;
    const a = dIn + .5, tg = Math.min(1.5, D * .28), b = a + tg;
    // Positions (px de la carte) : poignée au repère k, centre du bouton
    const hx = k => sl.offsetLeft + k * sl.offsetWidth, hy = () => sl.offsetTop + sl.offsetHeight / 2, bx = () => btn.offsetLeft + btn.offsetWidth * .62, by = () => btn.offsetTop + btn.offsetHeight * .62;
    const ticks = [...r.querySelectorAll('.tk-tick')], draw = k => {
      const v = 1 + k * (LV - 1);
      hd.style.left = (k * 100) + '%'; fill.style.transform = `scaleX(${k})`; lev.textContent = '×' + Math.round(v); amt.textContent = nf(MI * Math.round(v));
      ticks.forEach(t => t.classList.toggle('on', v >= +t.dataset.v - .001));
    };
    draw(0); gsap.set(cur, { opacity: 0 });
    const place = (x, y) => gsap.set(cur, { x, y });
    tl.fromTo(card, { opacity: 0, scale: 1.08, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(cur, { opacity: 0 }, { opacity: 1, duration: .25, ease: M.easeIn }, a - .3)
      .fromTo(o, { k: 0 }, { k: 1, duration: tg, ease: 'none', onUpdate: () => { const k = .6 * o.k + .4 * eIn(o.k); draw(k); place(hx(k), hy()); } }, a)
      .fromTo(hd, { scale: 1 }, { scale: 1.15, duration: .15, ease: M.easeIn }, a - .05).to(hd, { scale: 1, duration: .25, ease: M.easeOut }, b)
      .fromTo(o2, { k: 0 }, { k: 1, duration: .5, ease: M.easeIn, onUpdate: () => place(hx(1) + (bx() - hx(1)) * o2.k, hy() + (by() - hy()) * o2.k - Math.sin(o2.k * Math.PI) * 6) }, b + .15)
      .to(btn, { scale: .92, filter: 'brightness(1.4)', duration: .07, ease: M.easeOut }, b + .75).to(btn, { scale: 1, filter: 'brightness(1)', duration: .3, ease: M.easeIn }, b + .82)
      .to(cur, { scale: .84, duration: .07, ease: M.easeOut }, b + .75).to(cur, { scale: 1, duration: .15, ease: M.easeIn }, b + .82)
      .fromTo(q('.tk-ring'), { scale: .9, opacity: .9 }, { scale: 1.6, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, b + .75)
      .fromTo(q('.tk-b1'), { yPercent: 0, opacity: 1 }, { yPercent: -130, opacity: 0, duration: .3, ease: M.easeOut }, b + .8)
      .fromTo(q('.tk-b2'), { yPercent: 130, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: M.easeIn }, b + .9)
      .fromTo(q('.tk-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, b + .8)
      .to(cur, { x: '+=22', y: '+=26', opacity: 0, duration: .45, ease: M.easeOut }, b + 1.2)
      .to(card, { scale: 1.15, opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.tk-fl'), { rotationX: Math.sin(s * 1.2) * 3 * e, rotationY: Math.sin(s * .8 + 1) * 4 * e, y: Math.sin(s * 1.6) * 1 * e }), { M });
  },
}));
