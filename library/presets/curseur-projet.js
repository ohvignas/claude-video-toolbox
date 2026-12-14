// Curseur de projet : le curseur attrape la poignée d'une piste et la fait glisser d'étape en étape ; la piste se remplit, chaque étape s'allume au passage, la valeur monte.
// Entrée : la carte se redresse (rotateX 24° → 0°, échelle 0,9 → 1, flou 10 → 0 px, M.dur × 1,3, M.easeIn) ; le curseur arrive sur la poignée (0,4 s, M.easeIn).
// Vie : glissement à vitesse presque constante (60 % linéaire, 40 % M.easeIn) de « depart » à « arrivee » (s), poignée ×1,15 pendant la prise, compteur et étapes pilotés par la même progression ;
// push-in 1 → 1,03, reflet qui traverse à l'arrivée. Sortie : la carte s'efface dans le flou, le curseur s'éloigne (0,4 s, M.easeOut).
MotionLib.register('curseur-projet', ({ span, vie, esc, CURSOR }) => ({
  cat: 'Interface', name: 'Curseur de projet', duree: 5,
  use: 'Un parcours d\'étapes ou une durée que l\'on fait glisser (du script à la publication, de l\'idée au lancement)',
  desc: 'Carte de verre (66 cqmax, 90 % du cadre au plus) : titre, valeur qui monte de 0 à « valeur » (chiffres tabulaires), piste avec remplissage d\'accent et étapes sous la piste (≥ --texte-min) ; poignée blanche de 3,6 u tirée par un curseur de 5 u, glissement de « depart » à « arrivee » s (60 % linéaire + 40 % M.easeIn), étapes allumées quand la poignée les dépasse ; entrée rotateX 24° → 0° (M.dur × 1,3) ; push-in 1 → 1,03 ; sortie 0,4 s (M.easeOut).',
  params: { titre: 'Votre vidéo', etapes: 'Script,Tournage,Montage,Publication', valeur: 48, unite: 'h', depart: 1.1, arrivee: 3.7 },
  html(p) {
    const E = String(p.etapes).split(',').map(s => s.trim()).filter(Boolean), n = Math.max(2, E.length), X = i => (i / (n - 1) * 100).toFixed(2);
    return `<div class="ui"><div class="pj-persp"><div class="pj-fl"><div class="ui-g pj-card">
      <div class="pj-top"><span class="ui-ti pj-t">${esc(p.titre)}</span><span class="ui-ti ui-num pj-v"><b class="pj-n">0</b> <span class="pj-u">${esc(p.unite)}</span></span></div>
      <div class="pj-rail"><div class="pj-track"><i class="ui-on pj-fill"></i></div>
        ${E.map((e, i) => `<i class="pj-dot" style="left:${X(i)}%"></i><span class="pj-e${i === 0 ? ' f' : i === n - 1 ? ' l' : ''}${i % 2 ? ' o' : ''}" style="left:${X(i)}%;max-width:${(88 / (n - 1)).toFixed(1)}%">${esc(e)}</span>`).join('')}
        <i class="pj-h"><span class="pj-cw">${CURSOR}</span></i></div>
      <i class="ui-sheen pj-sh"></i></div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), card = q('.pj-card'), h = q('.pj-h'), fill = q('.pj-fill'), cw = q('.pj-cw'), num = q('.pj-n'), dots = [...r.querySelectorAll('.pj-dot')], es = [...r.querySelectorAll('.pj-e')], n = dots.length;
    const dOut = Math.min(.4, D / 6), dIn = Math.min(M.dur * 1.3, D / 4), a = Math.min(+p.depart || 1, D * .3), b = Math.max(a + .5, Math.min(+p.arrivee || D * .7, D - dOut - .5)), V = +p.valeur || 0, o = { k: 0 }, eIn = gsap.parseEase(M.easeIn);
    const draw = k => {
      h.style.left = (k * 100) + '%'; fill.style.transform = `scaleX(${k})`; num.textContent = Math.round(k * V);
      dots.forEach((d, i) => { const on = k >= i / (n - 1) - .001; d.classList.toggle('on', on); es[i].classList.toggle('on', on); });
    };
    draw(0);
    tl.fromTo(card, { opacity: 0, rotationX: 24, y: 6, scale: .9, filter: 'blur(10px)' }, { opacity: 1, rotationX: 0, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(cw, { x: 44, y: 52, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: .4, ease: M.easeIn }, a - .4)
      .fromTo(h, { scale: 1 }, { scale: 1.15, duration: .15, ease: M.easeIn }, a - .05)
      .fromTo(o, { k: 0 }, { k: 1, duration: b - a, ease: 'none', onUpdate: () => draw(.6 * o.k + .4 * eIn(o.k)) }, a)
      .to(h, { scale: 1, duration: .25, ease: M.easeOut }, b)
      .fromTo(q('.pj-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, b - .15)
      .to(cw, { x: 30, y: 38, opacity: 0, duration: .45, ease: M.easeOut }, b + .15)
      .to(card, { opacity: 0, scale: .97, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.pj-fl'), { scale: 1 + .03 * Math.min(1, s / D) * e, y: Math.sin(s * 1.7) * 1 * e }), { M });
  },
}));
