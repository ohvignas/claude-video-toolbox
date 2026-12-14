// Courbe à paliers : une courbe de croissance se trace avec une pointe brillante ; mot d'état, couleur et valeur changent à chaque palier (gris, jaune, vert, accent).
// Entrée : l'en-tête et la grille sortent du flou (M.dur, M.easeIn). Vie : la courbe se trace en 3 s au plus (65 % linéaire + 35 % M.easeIn), l'aire se révèle avec elle, la valeur monte
// de 0 à « max » (courbe en x^1,8), les repères de palier s'allument au passage ; pointe qui pulse (période 1 s). Sortie : fondu + descente de 4 px (0,35 s, M.easeOut).
MotionLib.register('courbe-a-paliers', ({ span, vie, esc }) => {
  let seq = 0;
  return {
    cat: 'Données', name: 'Courbe à paliers', duree: 5,
    use: 'Croissance, viralité, progression d\'une chaîne, de vues, de revenus',
    desc: 'Courbe de 300 × 150 (68 cqmax, 88 % du cadre) tracée en 3 s au plus (65 % linéaire, 35 % M.easeIn) avec aire dégradée et pointe qui pulse (1 s) ; mot d\'état (4,4 cqmax) et valeur de 8 cqmax (≥ --titre-min, séparateur français) qui changent de palier : gris, jaune, vert, accent ; repères verticaux pointillés et noms de palier (≥ --texte-min) qui s\'allument au passage ; entrée flou 8 px (M.dur) ; sortie 0,35 s (M.easeOut).',
    params: { max: 1200, unite: 'k', paliers: 'Stable,Ça monte,Ça marche,Viral' },
    html(p) {
      const id = 'cb' + (++seq), N = String(p.paliers).split(',').map(s => s.trim()).filter(Boolean);
      return `<div class="ui"><div class="cb-fl"><div class="cb-h"><span class="ui-ti cb-st">${esc(N[0] || '')}</span><b class="ui-ti ui-num cb-val">0</b></div>
        <div class="cb-box"><svg viewBox="0 0 300 150"><defs><clipPath id="${id}"><rect class="cb-clip" x="0" y="0" width="0" height="150"/></clipPath>
          <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
          <g class="cb-grid">${[30, 70, 110].map(y => `<path d="M0 ${y} H300"/>`).join('')}<path class="cb-ax" d="M0 140 H300"/></g>
          <g class="cb-mk">${N.slice(1).map(() => '<path d="M0 0 V140"/>').join('')}</g>
          <path class="cb-area" clip-path="url(#${id})" fill="url(#${id}g)" d="M10 120 C70 115 90 80 140 75 S220 30 290 12 L290 140 L10 140 Z"/>
          <path class="cb-line" pathLength="1" d="M10 120 C70 115 90 80 140 75 S220 30 290 12"/><circle class="cb-tip" r="5.5"/></svg></div>
        <div class="cb-names" style="--n:${N.length}">${N.map(n => `<span>${esc(n)}</span>`).join('')}</div></div></div>`;
    },
    build(r, tl, T, p, M) {
      const q = s => r.querySelector(s), D = span(r, tl, 5), line = q('.cb-line'), tip = q('.cb-tip'), clip = q('.cb-clip'), st = q('.cb-st'), val = q('.cb-val'), mk = [...r.querySelectorAll('.cb-mk path')], names = [...r.querySelectorAll('.cb-names span')];
      const N = String(p.paliers).split(',').map(s => s.trim()).filter(Boolean), n = Math.max(1, N.length), L = line.getTotalLength(), eIn = gsap.parseEase(M.easeIn), o = { k: 0 };
      const COL = ['var(--muted)', 'var(--warning)', 'var(--success)', 'var(--accent-light)'], col = i => COL[n > 1 ? Math.round(i * 3 / (n - 1)) : 0];
      const dIn = Math.min(M.dur, D / 5), dOut = Math.min(.35, D / 8), tc = Math.min(3, D * .6), t0 = dIn * .8, MAX = +p.max || 0;
      const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.unite;
      mk.forEach((m, i) => { const pp = line.getPointAtLength(L * (i + 1) / n); m.setAttribute('transform', `translate(${pp.x.toFixed(1)} 0)`); });
      names.forEach((e, i) => { e.style.left = ((i + .5) / n * 100) + '%'; });
      line.style.strokeDasharray = '1 2'; line.style.strokeDashoffset = 1;
      const draw = k => {
        const s = Math.min(n - 1, Math.floor(k * n)), c = col(s), pp = line.getPointAtLength(L * k);
        line.style.strokeDashoffset = 1 - k; clip.setAttribute('width', pp.x.toFixed(1));
        tip.setAttribute('cx', pp.x.toFixed(1)); tip.setAttribute('cy', pp.y.toFixed(1));
        st.textContent = N[s] || ''; val.textContent = nf(MAX * Math.pow(k, 1.8));
        [st, val, q('.cb-box svg')].forEach(e => { e.style.color = c; });
        mk.forEach((m, i) => m.classList.toggle('on', k >= (i + 1) / n)); names.forEach((e, i) => e.classList.toggle('on', i <= s));
      };
      draw(0);
      tl.fromTo(q('.cb-fl'), { opacity: 0, y: 6, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
        .fromTo(o, { k: 0 }, { k: 1, duration: tc, ease: 'none', onUpdate: () => draw(Math.max(.0005, .65 * o.k + .35 * eIn(o.k))) }, t0)
        .to(q('.cb-fl'), { opacity: 0, y: 4, duration: dOut, ease: M.easeOut }, D - dOut);
      vie(tl, D, (s, e) => tip.style.filter = `drop-shadow(0 0 ${(4 + 3 * Math.sin(s * 6.28) * e).toFixed(2)}px currentColor)`, { M });
    },
  };
});
