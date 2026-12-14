// Mot en vague : les lettres sortent du flou une à une puis ondulent ; sous le mot, un trait lumineux devient une onde qui vibre avec elles.
// Entrée : lettres flou 8 → 0 px, opacité 0 → 1 (M.dur / 2 chacune, M.easeIn), 0,02 s d'écart ; le trait se dessine de gauche à droite (M.dur).
// Vie : vague sinusoïdale continue (amplitude 0,12 em, 9 rad/s, la phase court de gauche à droite de 0,55 rad par lettre),
// onde de même phase sous le mot (amplitude 0,17 em, nulle aux extrémités) ; halo d'accent derrière.
// Sortie : le tout s'efface dans un flou de 10 px (M.easeOut) pendant que la vague retombe.
MotionLib.register('mot-en-vague', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Mot en vague', duree: 3,
  use: 'Un mot d\'ambiance qui vibre : rythme, musique, flow, énergie',
  desc: 'Mot ou phrase courte de 46 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) ; lettres qui sortent d\'un flou de 8 px, 0,02 s d\'écart (M.dur / 2, M.easeIn) ; vague de 0,12 em à 9 rad/s, déphasée de 0,55 rad par lettre ; onde lumineuse en dégradé d\'accent sous le mot, à la largeur des lignes réelles (0,17 em, nulle aux bouts) qui se dessine en M.dur ; sortie floue 10 px (M.easeOut).',
  params: { texte: 'Trouvez le *bon rythme*' },
  html: p => (fr.defs(), `<div class="tx"><i class="fr-halo mv-h" style="left:30%;top:25%;width:40%;height:50%"></i>
    <svg class="tx-svg" aria-hidden="true"><path class="fr-trait mv-o" d=""/></svg>
    <div class="tx-t mv-t" style="--fs:9.6cqmax;--fw:13cqw">${fr.rich(p.texte, 'tx-a')}</div></div>`),
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), t = r.querySelector('.mv-t'), o = r.querySelector('.mv-o'), D = span(r, tl, 3);
    const ch = SplitText.create(t, { type: 'words,chars' }).chars, d = Math.min(M.dur, D / 3), dOut = Math.min(M.dur, D / 4);
    const st = Math.min(.02, D * .2 / Math.max(1, ch.length));
    tl.fromTo(ch, { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: d / 2, ease: M.easeIn, stagger: st }, 0)
      .fromTo(r.querySelector('.mv-h'), { opacity: 0, scale: .7 }, { opacity: .8, scale: 1, duration: d * 2, ease: M.easeIn }, 0)
      .to(box, { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    // Rectangle réel des lignes de texte (union des boîtes des nœuds texte), en px locaux du titre
    const lignes = () => {
      const tr = t.getBoundingClientRect(), k = (tr.width / t.offsetWidth) || 1, w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), rg = document.createRange();
      let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity, n;
      while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); for (const q of rg.getClientRects()) { a = Math.min(a, q.left); b = Math.min(b, q.top); c = Math.max(c, q.right); d = Math.max(d, q.bottom); } }
      return a === Infinity ? { x: 0, y: 0, w: t.offsetWidth, h: t.offsetHeight } : { x: (a - tr.left) / k, y: (b - tr.top) / k, w: (c - a) / k, h: (d - b) / k };
    };
    vie(tl, D, (s, e) => {
      const fs = parseFloat(getComputedStyle(t).fontSize) || 40, A = .12 * fs * Math.min(1, s / .4) * e;
      ch.forEach((c, i) => gsap.set(c, { y: Math.sin(s * 9 - i * .55) * A }));
      // Onde sous le texte (mesurée à chaque image : la police peut arriver après le montage)
      // Largeur prise sur les lignes réelles (pas sur la boîte), 4 % de retrait à chaque bout
      const R = lignes(), x0 = t.offsetLeft + R.x + .04 * R.w, x1 = t.offsetLeft + R.x + .96 * R.w, y = t.offsetTop + t.offsetHeight + .22 * fs;
      const L = x1 - x0, draw = Math.min(1, s / d);
      let path = `M${x0.toFixed(1)} ${y.toFixed(1)}`;
      for (let k = 1; k <= 60 * draw; k++) {
        const x = x0 + L * k / 60;
        path += ` L${x.toFixed(1)} ${(y + Math.sin(s * 9 - (x - x0) / (.55 * fs) * .55 * 1.8) * A * 1.4 * Math.sin(Math.PI * k / 60)).toFixed(1)}`;
      }
      o.setAttribute('d', path);
    }, { M });
  },
}));
