// Phrase tapée 3D : barre de saisie en verre laqué qui flotte dans un studio (Three.js, rendu réaliste avec ombre et flou de mouvement).
// Entrée : la barre monte (-1,2 → 0), bascule de 0,7 rad à plat et grandit ×0,7 → 1 (0,7 s au plus, M.easeIn).
// Vie : la phrase se tape lettre par lettre (au plus 0,045 s par lettre, ≤ 45 % du clip, mot clé en accent clair), curseur qui clignote
// (période 0,77 s) ; le bouton d'envoi laqué s'enfonce (M.easeIn) puis remonte avec un rebond (back.out(3)) ; la barre flotte
// (±0,05 en hauteur, ±0,14 rad en lacet) et la caméra dérive (±0,25). Sortie : la barre s'envole (+2,6) en basculant (M.easeOut).
// 9:16 : barre plus étroite (2,9 au lieu de 4,8), caméra reculée pour la garder entière dans le cadre. Phrase longue : deux lignes, barre plus haute.
MotionLib.register('phrase-tapee-3d', ({ span, threeKit }) => ({
  cat: 'Texte & titres', name: 'Phrase tapée 3D', duree: 4,
  use: 'Prompt d\'IA, recherche, « je demande à l\'outil… » en version premium',
  desc: 'Barre en verre laqué 4,8 × 0,82 (2,9 de large en 9:16 ; 1,15 de haut et deux lignes si la phrase est longue), texte de corps 0,24 (≥ --texte-min) qui entre en basculant de 0,7 rad (≤ 0,7 s, M.easeIn) ; frappe ≤ 0,045 s/lettre (≤ 45 % du clip), mot clé en accent clair, curseur 0,77 s ; bouton d\'envoi laqué enfoncé puis relâché (back.out(3)) ; flottement ±0,05 et lacet ±0,14 rad, caméra qui dérive ±0,25 ; sortie : envol de 2,6 (M.easeOut). Rendu réaliste (HDRI, ombre douce, flou de mouvement).',
  params: { texte: 'Monte-moi une vidéo de *30 secondes*', lumiere: 200 },
  signature: { ease: 'back.out(3)', raison: 'Le bouton relâché remonte comme une touche à ressort : un dépassement net, puis il se pose.' },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg } = threeKit(r);
    const rendu = realiste({ tourne: (+p.lumiere || 0) * Math.PI / 180 });   // lumiere = angle du studio en degrés
    const m = String(p.texte).match(/^([^*]*)\*([^*]+)\*(.*)$/) || [0, String(p.texte), '', ''];
    const A = m[1], ACC = m[2], B = m[3], FULL = A + ACC + B, D = span(r, tl, 4);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, por = W < H;
    // Barre : 16:9 large (4,8), 9:16 étroite (2,9) ; deux lignes (retour au mot) si la phrase ne tient pas sur une ligne au corps de base
    const fs0 = por ? .2 : .24, BW = por ? 2.9 : 4.8, TW = BW - 1.05;
    const mc = document.createElement('canvas').getContext('2d'); mc.font = font('--font-title', 700, fs0 * 100);
    const deux = mc.measureText(FULL).width / 100 > TW - .2;
    const BH = deux ? Math.max(1.15, fs0 * 2.6 + .5) : .82, TH = BH - .14;
    const g = new THREE.Group(); scene.add(g);
    g.add(slab(BW, BH, .26, .3, mats.card()));
    // Lignes [début, fin[ dans FULL : une en 16:9 ; en 9:16, coupure au dernier espace qui tient dans la largeur (deux lignes au plus)
    const lignes = (c, maxW) => {
      if (!deux || c.measureText(FULL).width <= maxW) return [[0, FULL.length]];
      let cut = null; const re = /\s+/g; let mm;
      while ((mm = re.exec(FULL))) { if (c.measureText(FULL.slice(0, mm.index)).width <= maxW) cut = [mm.index, mm.index + mm[0].length]; else break; }
      return cut ? [[0, cut[0]], [cut[1], FULL.length]] : [[0, FULL.length]];
    };
    const txt = face(TW, TH, (c, n = 0, caret = true) => {
      // Corps .24 (16:9) ou .2 (9:16), réduit si la phrase est trop longue pour tenir (sur deux lignes au plus)
      let fs = fs0; c.font = font('--font-title', 700, fs);
      const room = deux ? (TW - .2) * 1.85 : TW - .2, w0 = c.measureText(FULL).width;
      if (w0 > room) { fs *= room / w0; c.font = font('--font-title', 700, fs); }
      c.textBaseline = 'middle';
      const ls = lignes(c, TW - .2), lh = fs * 1.3, y0 = TH / 2 - (ls.length - 1) * lh / 2;
      let cx = .1, cy = y0;
      ls.forEach(([a, b], li) => {
        let x = .1; const y = y0 + li * lh;
        if (n < a) return;
        for (let i = a; i < b && i < n; i++) {
          c.fillStyle = i >= A.length && i < A.length + ACC.length ? T('--accent-light') : T('--text');
          c.fillText(FULL[i], x, y); x += c.measureText(FULL[i]).width;
        }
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
    // Caméra : la barre (plus 0,8 de marge) tient dans la largeur visible, fov vertical 40°
    const camZ = Math.max(4.4, (BW + .8) / (2 * Math.tan(20 * Math.PI / 180) * (W / H)));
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
