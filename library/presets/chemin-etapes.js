// Chemin d'étapes : un trait lumineux se dessine en chemin sinueux à travers le cadre, suivi d'un point brillant ; à chaque étape un repère (pictogramme, coche, légende) se pose ; un compteur monte.
// Entrée : titre (M.dur, M.easeIn) et dézoom 1,08 → 1 (1,2 s). Vie : le trait avance de « depart » à « arrivee » s à vitesse presque constante (60 % linéaire + 40 % M.easeIn),
// chaque repère se pose en passant (0,4 s, back.out(2.2)) avec sa coche 0,25 s plus tard. Mise en page : chemin horizontal en 16:9, vertical en 9:16. Sortie : fondu + flou (0,35 s, M.easeOut).
MotionLib.register('chemin-etapes', ({ span, vie, fr, esc, icon }) => ({
  cat: 'Données', name: 'Chemin d\'étapes', duree: 5.5,
  use: 'Un parcours de l\'idée au lancement, une feuille de route, un fil rouge',
  desc: 'Trait de lumière en dégradé (3,4 px, lueur) qui trace un chemin sinueux (horizontal en 16:9, vertical en 9:16) de « depart » à « arrivee » s ; point brillant en tête ; 4 repères de 7 u (pictogramme, coche verte, légende ≥ --texte-min) qui se posent au passage (0,4 s, back.out(2.2)) ; titre de 6 cqmax (≥ --titre-min) en haut ; compteur qui monte de 0 à « valeur » ; dézoom 1,08 → 1 ; sortie 0,35 s (M.easeOut).',
  params: { titre: 'Un seul *fil rouge*', etapes: 'Idée,Maquette,Appli,Lancement', valeur: 48, unite: 'jours', depart: .7, arrivee: 4.2 },
  signature: { ease: 'back.out(2.2)', raison: 'Chaque repère se plante sur le chemin avec un petit rebond, comme une épingle posée sur une carte.' },
  html(p) {
    fr.defs();
    const E = String(p.etapes).split(',').map(s => s.trim()).filter(Boolean).slice(0, 6), IC = ['lightbulb', 'palette', 'smartphone', 'rocket', 'sparkles', 'check'];
    const mk = `${E.map((e, i) => `<div class="ce-m"><span class="ui-g ce-bub">${icon(i === E.length - 1 ? 'rocket' : IC[i % IC.length])}<i class="ce-ok">${icon('check')}</i></span><span class="ce-lab">${esc(e)}</span></div>`).join('')}`;
    const box = (cls, d, vb) => `<div class="ce-box ${cls}"><svg viewBox="${vb}" preserveAspectRatio="none"><path class="ce-gh" d="${d}"/><path class="fr-trait ce-ch" pathLength="1" d="${d}"/><circle class="ce-pt" r="5"/></svg>${mk}</div>`;
    return `<div class="ui"><div class="ce-fl">${box('ce-land', 'M46 222 C88 222 100 164 156 164 C218 164 204 208 266 208 C328 208 318 124 372 106 C404 95 416 78 428 74', '0 0 480 270')}
      ${box('ce-port', 'M50 440 C50 388 200 398 200 340 C200 284 66 294 66 236 C66 180 206 190 206 134 C206 104 196 96 190 92', '0 0 270 480')}
      <div class="tx-t ce-t" style="--fs:6cqmax;--fw:10cqw">${fr.rich(p.titre, 'tx-a')}</div>
      <div class="ce-v"><b class="ui-num ce-n tx-a">0</b> <span>${esc(p.unite)}</span></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), por = r.clientWidth < r.clientHeight, keep = r.querySelector(por ? '.ce-port' : '.ce-land'), drop = r.querySelector(por ? '.ce-land' : '.ce-port');
    drop.remove();
    const D = span(r, tl, 5.5), ch = keep.querySelector('.ce-ch'), pt = keep.querySelector('.ce-pt'), ms = [...keep.querySelectorAll('.ce-m')], n = ms.length, L = ch.getTotalLength(), vb = keep.querySelector('svg').viewBox.baseVal;
    const dOut = Math.min(.35, D / 8), a = Math.min(+p.depart || .7, D * .2), b = Math.max(a + 1, Math.min(+p.arrivee || D * .75, D - dOut - .3)), N = +p.valeur || 0, num = q('.ce-n'), eIn = gsap.parseEase(M.easeIn), o = { k: 0 };
    const stops = ms.map((_, i) => n === 4 ? [0, .33, .58, 1][i] : i / Math.max(1, n - 1));
    // Repères posés sur le chemin (en % du cadre), au bon endroit quel que soit le format
    ms.forEach((m, i) => { const pp = ch.getPointAtLength(L * (stops[i] || 0)); m.style.left = (pp.x / vb.width * 100) + '%'; m.style.top = (pp.y / vb.height * 100) + '%'; });
    ch.style.strokeDasharray = '1 2'; ch.style.strokeDashoffset = 1;
    gsap.set(pt, { opacity: 0 });
    const draw = k => { ch.style.strokeDashoffset = 1 - k; const pp = ch.getPointAtLength(L * k); pt.setAttribute('cx', pp.x); pt.setAttribute('cy', pp.y); num.textContent = Math.round(k * N); };
    draw(0);
    tl.fromTo(q('.ce-t'), { opacity: 0, y: 8, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: M.dur, ease: M.easeIn }, 0)
      .fromTo(q('.ce-fl'), { scale: 1.08 }, { scale: 1, duration: 1.2, ease: M.easeIn }, 0)
      .fromTo(pt, { opacity: 0 }, { opacity: 1, duration: .15, ease: 'none' }, a)
      .fromTo(o, { k: 0 }, { k: 1, duration: b - a, ease: 'none', onUpdate: () => draw(.6 * o.k + .4 * eIn(o.k)) }, a)
      .to(pt, { opacity: 0, duration: .3, ease: M.easeOut }, b + .1)
      .fromTo(q('.ce-v'), { opacity: 0, x: 8 }, { opacity: 1, x: 0, duration: M.dur, ease: M.easeIn }, a);
    ms.forEach((m, i) => {
      const t = a + (b - a) * ((stops[i] || 0)) * .85;
      tl.fromTo(m.querySelector('.ce-bub'), { scale: 0, opacity: 0, transformOrigin: '50% 100%' }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2.2)' }, t)
        .fromTo(m.querySelector('.ce-ok'), { scale: 0 }, { scale: 1, duration: .3, ease: 'back.out(2.2)' }, t + .25)
        .fromTo(m.querySelector('.ce-lab'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .3, ease: M.easeIn }, t + .1);
    });
    tl.to(q('.ce-fl'), { opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => pt.setAttribute('r', (5 + Math.sin(s * 6) * .8 * e).toFixed(2)), { M });
  },
}));
