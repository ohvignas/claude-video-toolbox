// Phrase tapée 3D : barre de saisie en verre laqué qui flotte dans un studio (Three.js, rendu réaliste avec ombre et flou de mouvement).
// Entrée : la barre monte (-1,2 → 0), bascule de 0,7 rad à plat et grandit ×0,7 → 1 (0,7 s au plus, M.easeIn).
// Vie : la phrase se tape lettre par lettre (au plus 0,045 s par lettre, ≤ 45 % du clip, mot clé en accent clair), curseur qui clignote
// (période 0,77 s) ; le bouton d'envoi laqué s'enfonce (M.easeIn) puis remonte avec un rebond (back.out(3)) ; la barre flotte
// (±0,05 en hauteur, ±0,14 rad en lacet) et la caméra dérive (±0,25). Sortie : la barre s'envole (+2,6) en basculant (M.easeOut).
// 9:16 : barre plus étroite (2,9 au lieu de 5,2), caméra reculée pour la garder entière dans le cadre. Corps jamais sous --texte-min :
// une phrase longue passe sur 2 lignes (3 en 9:16, plus si besoin) et la barre grandit, au lieu de rapetisser le texte.
MotionLib.register('phrase-tapee-3d', ({ span, threeKit }) => ({
  cat: 'Texte & titres', name: 'Phrase tapée 3D', duree: 4,
  use: 'Prompt d\'IA, recherche, « je demande à l\'outil… » en version premium',
  desc: 'Barre en verre laqué 5,2 × 0,82 (2,9 de large en 9:16), texte de corps 0,24 (0,2 en 9:16), réduit au plus à 0,16 en 16:9 pour tenir sur une ligne, jamais sous --texte-min (converti en unités monde) : au-delà, 2 lignes (3 ou plus en 9:16) et la barre grandit ; la barre entre en basculant de 0,7 rad (≤ 0,7 s, M.easeIn) ; frappe ≤ 0,045 s/lettre (≤ 45 % du clip), mot clé en accent clair, curseur 0,77 s ; bouton d\'envoi laqué enfoncé puis relâché (back.out(3)) ; flottement ±0,05 et lacet ±0,14 rad, caméra qui dérive ±0,25 ; sortie : envol de 2,6 (M.easeOut). Rendu réaliste (HDRI, ombre douce, flou de mouvement).',
  params: { texte: 'Monte-moi une vidéo de *30 secondes*', lumiere: 200 },
  signature: { ease: 'back.out(3)', raison: 'Le bouton relâché remonte comme une touche à ressort : un dépassement net, puis il se pose.' },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg } = threeKit(r);
    const rendu = realiste({ tourne: (+p.lumiere || 0) * Math.PI / 180 });   // lumiere = angle du studio en degrés
    const m = String(p.texte).match(/^([^*]*)\*([^*]+)\*(.*)$/) || [0, String(p.texte), '', ''];
    const A = m[1], ACC = m[2], B = m[3], FULL = A + ACC + B, D = span(r, tl, 4);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, por = W < H;
    // Barre : 16:9 large (5,2), 9:16 étroite (2,9). Caméra : la barre (plus 0,8 de marge) tient dans la largeur visible (fov vertical 40°).
    const BW = por ? 2.9 : 5.2, TW = BW - 1.05, room = TW - .2;
    const camZ = Math.max(4.4, (BW + .8) / (2 * Math.tan(20 * Math.PI / 180) * (W / H)));
    // Corps minimal : --texte-min (px à 1920 de large, scène de réf. ×4) converti en unités monde au plan de la barre, +10 % de marge
    const fmin = 1.1 * (parseFloat(T('--texte-min')) || 36) / 4 * (2 * camZ * Math.tan(20 * Math.PI / 180)) / H;
    // Retour au mot : lignes [début, fin[ de FULL qui tiennent dans maxW ; mesure à 100 px puis ramenée au corps f
    // (au corps réel, ≈ 0,2 px, le navigateur applique un corps minimal : largeurs et dessin faux)
    const mc = document.createElement('canvas').getContext('2d');
    const mesure = (f, x, k = mc) => { k.font = font('--font-title', 700, 100); return k.measureText(x).width * f / 100; };
    const wrap = (f, maxW, k = mc) => {
      const c = { measureText: x => ({ width: mesure(f, x, k) }) };
      const out = []; let a = 0;
      while (a < FULL.length) {
        let cut = null; const re = /\s+/g; re.lastIndex = a; let mm;
        if (c.measureText(FULL.slice(a)).width <= maxW) { out.push([a, FULL.length]); break; }
        while ((mm = re.exec(FULL))) { if (c.measureText(FULL.slice(a, mm.index)).width <= maxW) cut = [mm.index, mm.index + mm[0].length]; else break; }
        if (!cut) { out.push([a, FULL.length]); break; }   // un mot plus long que la ligne : la ligne déborde, la barre s'élargit plus bas
        out.push([a, cut[0]]); a = cut[1];
      }
      return out;
    };
    // Corps et nombre de lignes : le plus grand corps qui tient sur 1 ligne (16:9 : ≥ 0,16, un prompt de 35 signes reste sur une ligne), sinon 2, sinon 3 (9:16), jamais sous fmin ;
    // si rien ne tient au corps minimal, autant de lignes qu'il faut (la barre grandit)
    const at = f => wrap(f, room * .94);
    const fs0 = Math.max(fmin, por ? .2 : .24), plan = por ? [[1, .2], [2, .15], [3, 0]] : [[1, .16], [2, .16], [3, 0]];
    let FS = Math.max(fmin, fs0), NL = 0;
    search: for (const [nl, lo] of plan) for (let f = fs0; f >= Math.max(fmin, lo) - 1e-6; f -= .005) if (at(f).length <= nl) { FS = f; NL = nl; break search; }
    if (!NL) { FS = fmin; NL = at(fmin).length; }
    const BH = Math.max(.82, NL * FS * 1.3 + .42), TH = BH - .14;
    const g = new THREE.Group(); scene.add(g);
    g.add(slab(BW, BH, .26, .3, mats.card()));
    const txt = face(TW, TH, (c, n = 0, caret = true) => {
      // Corps FS choisi au montage (≥ --texte-min) ; retour à la ligne recalculé avec la police réellement chargée
      // Dessin au corps 100 px réduit par échelle : un corps de 0,2 px est grossi par le navigateur (corps minimal), dessin et mesure divergent
      const fs = FS; c.font = font('--font-title', 700, 100); c.textBaseline = 'middle';
      const ls = wrap(fs, room, c), lh = fs * 1.3, y0 = TH / 2 - (ls.length - 1) * lh / 2;
      let cx = .1, cy = y0;
      ls.forEach(([a, b], li) => {
        let x = .1; const y = y0 + li * lh;
        if (n < a) return;
        for (let i = a; i < b && i < n; i++) {
          x = .1 + mesure(fs, FULL.slice(a, i), c);   // position prise sur le préfixe mesuré à 100 px (crénage compris)
          c.fillStyle = i >= A.length && i < A.length + ACC.length ? T('--accent-light') : T('--text');
          c.save(); c.translate(x, y); c.scale(fs / 100, fs / 100); c.fillText(FULL[i], 0, 0); c.restore();
        }
        x = .1 + mesure(fs, FULL.slice(a, Math.min(b, n)), c);
        cx = x; cy = y;
      });
      if (caret) { c.fillStyle = T('--accent-light'); c.fillRect(cx + .02, cy - fs * .6, .022, fs * 1.2); }
    });
    txt.position.set(-BW / 2 + .1 + TW / 2, 0, .135); g.add(txt);
    const btn = new THREE.Group(); btn.position.set(BW / 2 - .5, 0, .13); g.add(btn);
    btn.add(slab(.58, .58, .22, .2, mats.accent()));
    const arrow = face(.58, .58, c => {
      c.strokeStyle = '#fff'; c.lineWidth = .05; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(.29, .42); c.lineTo(.29, .17); c.moveTo(.18, .27); c.lineTo(.29, .16); c.lineTo(.4, .27); c.stroke();
    });
    arrow.position.z = .112; btn.add(arrow);
    const dIn = Math.min(.7, D / 5), dOut = Math.min(.55, D / 6), CPS = Math.min(.045, D * .45 / Math.max(1, FULL.length));
    const T0 = dIn * .8, Tend = T0 + FULL.length * CPS, Tpress = Math.min(Tend + .35, D - dOut - .5);
    let lastKey = '';
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut);
      const n = Math.max(0, Math.min(FULL.length, Math.floor((t - T0) / CPS)));
      const caret = t < Tend + .05 || Math.floor(t * 2.6) % 2 === 0;
      const key = n + '|' + caret; if (key !== lastKey) { txt.userData.update(n, caret); lastKey = key; }
      const pr = seg(t, Tpress, .12, M.easeIn) * (1 - seg(t, Tpress + .12, .35, 'back.out(3)'));
      btn.position.z = .13 - pr * .1; btn.scale.setScalar(1 - pr * .08);
      g.scale.setScalar(Math.max(.001, .7 + .3 * a));
      g.position.y = (1 - a) * -1.2 + z * 2.6 + Math.sin(t * 1.6) * .05;
      g.rotation.x = (1 - a) * .7 - .1 + Math.sin(t * .9) * .04 - z * .4;
      g.rotation.y = Math.sin(t * .6) * .14 - .06;
      cam.position.set(Math.sin(t * .4) * .25, .15, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
