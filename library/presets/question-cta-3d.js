// Question + appel à l'action 3D : carte en verre laqué qui se redresse avec la question, bouton laqué en relief enfoncé puis retourné sur son dos « validé » (Three.js, rendu réaliste).
// Entrée : la carte monte (−1,5 → 0), se redresse (0,9 rad → 0) et grandit (×0,85 → 1) en 0,9 s au plus (M.easeIn). Clic à l'instant « quand » : le bouton s'enfonce de 0,12 (0,12 s)
// puis remonte (0,3 s), pivote d'un demi-tour (0,7 s, back.out(1.6)) et montre « Abonné » au dos, la couleur passant de l'accent au succès (0,3 s).
// Vie : la carte flotte (±0,05 en hauteur, ±0,03 rad), lacet de ±0,12 rad (période 10 s). Sortie : la carte rétrécit à zéro (M.easeOut, 0,5 s).
// 9:16 : carte plus haute (2,9 × 2,5), question sur deux lignes, caméra reculée pour la garder entière.
MotionLib.register('question-cta-3d', ({ span, threeKit }) => ({
  cat: 'Appels à l\'action', name: 'Question + appel à l\'action 3D', duree: 4.6,
  use: 'Fin de vidéo en version premium : question, bouton à cliquer, validation',
  desc: 'Carte en verre laqué 3,6 × 1,9 (2,9 × 2,5 en 9:16, question sur deux lignes ; rendu réaliste : HDRI, ombre douce, flou de mouvement) qui se redresse en 0,9 s (M.easeIn) ; question (corps 0,26, ≥ --titre-min) avec mot clé en accent clair ; bouton laqué en relief enfoncé de 0,12 (0,12 s) à « quand » s, puis demi-tour de 0,7 s (back.out(1.6)) qui révèle l\'état validé au dos, de l\'accent au succès (0,3 s) ; flottement ±0,05 ; sortie : M.easeOut.',
  params: { texte: 'Prêt à *monter* tes vidéos ?', bouton: 'S\'abonner', fait: 'Abonné', quand: 1.9, lumiere: 200 },
  signature: { ease: 'back.out(1.6)', raison: 'Le bouton retourné dépasse légèrement son demi-tour puis se pose, comme une pièce qu\'on fait pivoter.' },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg, col } = threeKit(r);
    const rendu = realiste({ tourne: (+p.lumiere || 0) * Math.PI / 180 });   // lumiere = angle du studio en degrés
    const D = span(r, tl, 4.6), W = r.clientWidth || 480, H = r.clientHeight || 270, por = W < H;
    const m = String(p.texte).match(/^([^*]*)\*([^*]+)\*(.*)$/) || [0, String(p.texte), '', ''];
    const A = m[1], ACC = m[2], FULL = A + ACC + m[3];
    const BW = por ? 2.9 : 3.6, BH = por ? 2.5 : 1.9;
    const g = new THREE.Group(); scene.add(g);
    g.add(slab(BW, BH, .14, .22, mats.card()));
    // Question : une ligne (16:9) ou deux lignes coupées à l'espace le plus proche du milieu (9:16), corps réduit pour tenir dans la largeur
    const mc = document.createElement('canvas').getContext('2d');
    let cut = -1;
    if (por) { const mid = FULL.length / 2; for (let i = 0; i < FULL.length; i++) if (FULL[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i; }
    const ranges = cut < 0 ? [[0, FULL.length]] : [[0, cut], [cut + 1, FULL.length]];
    const qh = por ? 1.1 : .7, QW = BW - .3;
    const q = face(BW - .2, qh, c => {
      let fs = .26; c.font = font('--font-title', 800, fs);
      const wmax = Math.max(...ranges.map(([a, b]) => c.measureText(FULL.slice(a, b)).width));
      if (wmax > QW) { fs *= QW / wmax; c.font = font('--font-title', 800, fs); }
      c.textBaseline = 'middle';
      ranges.forEach(([a, b], li) => {
        const y = qh / 2 + (li - (ranges.length - 1) / 2) * fs * 1.25;
        let x = (BW - .2) / 2 - c.measureText(FULL.slice(a, b)).width / 2;
        // runs : avant / mot clé / après, découpés sur la ligne
        [[0, A.length, '--text'], [A.length, A.length + ACC.length, '--accent-light'], [A.length + ACC.length, FULL.length, '--text']].forEach(([s0, s1, n]) => {
          const lo = Math.max(a, s0), hi = Math.min(b, s1); if (hi <= lo) return;
          const seg_ = FULL.slice(lo, hi); c.fillStyle = T(n); c.fillText(seg_, x, y); x += c.measureText(seg_).width;
        });
      });
    });
    q.position.set(0, por ? .5 : .4, .072); g.add(q);
    const btn = new THREE.Group(); btn.position.set(0, por ? -.7 : -.4, .2); g.add(btn);
    const bm = mats.accent(); btn.add(slab(1.8, .5, .24, .25, bm));
    // Faces du bouton : libellé au recto ; coche tracée + libellé validé au verso (pivoté d'un demi-tour)
    const lab = (s, ry, check) => {
      const f = face(1.7, .46, c => {
        c.font = font('--font-title', 800, .19); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const w = c.measureText(s).width, ox = check ? .12 : 0;
        c.fillText(s, .85 + ox, .24);
        if (check) { c.strokeStyle = '#fff'; c.lineWidth = .045; c.lineCap = c.lineJoin = 'round'; const x = .85 - w / 2 - .12 + ox; c.beginPath(); c.moveTo(x - .1, .25); c.lineTo(x - .03, .32); c.lineTo(x + .09, .16); c.stroke(); }
      });
      f.rotation.y = ry; f.position.z = ry ? -.122 : .122; btn.add(f);
    };
    lab(p.bouton, 0, false); lab(p.fait, Math.PI, true);
    const acc = col('--accent'), ok = col('--success');
    const camZ = Math.max(4.8, (BW + .8) / (2 * Math.tan(20 * Math.PI / 180) * (W / H)));
    const P = Math.min(Math.max(1.2, +p.quand || 1.9), D - 1.8), dIn = Math.min(.9, D / 4), dOut = Math.min(.5, D / 6);
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut);
      const press = seg(t, P, .12, M.easeOut) * (1 - seg(t, P + .12, .3, M.easeIn)), f = seg(t, P + .25, .7, 'back.out(1.6)');
      g.rotation.x = (1 - a) * .9 - .05 + Math.sin(t * 1.1) * .03;
      g.rotation.y = Math.sin(2 * Math.PI * t / 10) * .12;
      g.position.y = (1 - a) * -1.5 + Math.sin(t * 1.5) * .05;
      g.scale.setScalar(Math.max(.001, (.85 + .15 * a) * (1 - z)));
      btn.position.z = .2 - press * .12 + f * .1 * (1 - f) * 4;
      btn.rotation.y = f * Math.PI;
      bm.color.copy(acc).lerp(ok, seg(t, P + .45, .3, 'none'));
      cam.position.set(0, 0, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
