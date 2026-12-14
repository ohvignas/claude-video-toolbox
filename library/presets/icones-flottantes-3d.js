// Icônes flottantes 3D : tuiles laquées épaisses portant un pictogramme (Three.js, rendu réaliste : HDRI, ombre douce, flou de mouvement).
// Pictogrammes : Lucide 0.460.0 (ISC, lucide.dev) ; un tracé par élément SVG, séparés par « | ».
// Entrée : chaque tuile jaillit de la profondeur (z −3 → posée, −0,6 en hauteur) en tournant (0,75 s, ressort back.out(1.6)), décalée de 0,12 s.
// Vie : flottement ±0,06 (1,3 rad/s), les tuiles pivotent de ±0,1 rad pour que les reflets du studio glissent, caméra qui dérive ±0,2.
// Sortie : les tuiles repartent vers l'extérieur (+2,5 en x, +0,8 en y, +1,5 en z) en rétrécissant de 70 % (0,55 s, M.easeOut).
// Fusion (option, `fusion` = instant en s) : les tuiles glissent au centre, se fondent en une seule (`iconefin`, `labelfin`) : « une équipe → vous ».
// Dispositions : `autour` = tuiles aux coins (centre libre pour un titre ; `zone` = droite : côté droit seulement) ; `ligne` = en rang avec légendes.
MotionLib.register('icones-flottantes-3d', ({ span, threeKit }) => ({
  cat: 'Objets 3D', name: 'Icônes flottantes 3D', duree: 3.5,
  use: 'Habiller un titre (tuiles autour du texte), présenter des rôles ou des métiers (tuiles en ligne avec légende), puis les réunir en une seule',
  desc: '9:16 : caméra reculée, emplacements resserrés en x et étirés en y. Tuiles laquées 0,9 × 0,9 × 0,3 (verre fumé, ou accent pour la tuile mise en avant `rose`) portant un pictogramme Lucide ; jaillissent de la profondeur en tournant (0,75 s, back.out(1.6), 0,12 s d\'écart), flottent ±0,06, pivotent ±0,1 rad, caméra ±0,2 ; sortie vers l\'extérieur en rétrécissant de 70 % (0,55 s, M.easeOut). `ligne` : rang centré avec légendes (corps 0,16) ; `autour` : coins, centre libre ; `fusion` : toutes se réunissent en une tuile. 32 pictogrammes (liste dans icones). Rendu réaliste.',
  params: { icones: 'smartphone,lightbulb,sparkles,layers', labels: '', disposition: 'autour', rose: 1, fusion: 0, iconefin: 'user', labelfin: '', y: -0.5, zone: 'tout', lumiere: 160 },
  signature: { ease: 'back.out(1.6)', raison: 'Les tuiles se posent comme des objets lancés : un léger dépassement, puis elles se stabilisent.' },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const ICONS = {
      'smartphone': 'M7.0 2.0h10.0a2.0 2.0 0 0 1 2.0 2.0v16.0a2.0 2.0 0 0 1 -2.0 2.0h-10.0a2.0 2.0 0 0 1 -2.0 -2.0v-16.0a2.0 2.0 0 0 1 2.0 -2.0z|M12 18h.01',
      'lightbulb': 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5|M9 18h6|M10 22h4',
      'sparkles': 'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z|M20 3v4|M22 5h-4|M4 17v2|M5 18H3',
      'briefcase': 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16|M4.0 6.0h16.0a2.0 2.0 0 0 1 2.0 2.0v10.0a2.0 2.0 0 0 1 -2.0 2.0h-16.0a2.0 2.0 0 0 1 -2.0 -2.0v-10.0a2.0 2.0 0 0 1 2.0 -2.0z',
      'store': 'm2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7|M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8|M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4|M2 7h20|M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7',
      'trending-up': 'M22 7 L13.5 15.5 L8.5 10.5 L2 17|M16 7 L22 7 L22 13',
      'graduation-cap': 'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z|M22 10v6|M6 12.5V16a6 3 0 0 0 12 0v-3.5',
      'compass': 'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z|M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
      'heart': 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
      'palette': 'M13.0 6.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M17.0 10.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M8.0 7.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M6.0 12.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z',
      'code': 'M16 18 L22 12 L16 6|M8 6 L2 12 L8 18',
      'clapperboard': 'M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z|m6.2 5.3 3.1 3.9|m12.4 3.4 3.1 4|M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
      'megaphone': 'm3 11 18-5v12L3 14v-3z|M11.6 16.8a3 3 0 1 1-5.8-1.6',
      'user': 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2|M8.0 7.0a4.0 4.0 0 1 0 8.0 0a4.0 4.0 0 1 0 -8.0 0',
      'users': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2|M5.0 7.0a4.0 4.0 0 1 0 8.0 0a4.0 4.0 0 1 0 -8.0 0|M22 21v-2a4 4 0 0 0-3-3.87|M16 3.13a4 4 0 0 1 0 7.75',
      'globe': 'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0|M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20|M2 12h20',
      'calendar': 'M8 2v4|M16 2v4|M5.0 4.0h14.0a2.0 2.0 0 0 1 2.0 2.0v14.0a2.0 2.0 0 0 1 -2.0 2.0h-14.0a2.0 2.0 0 0 1 -2.0 -2.0v-14.0a2.0 2.0 0 0 1 2.0 -2.0z|M3 10h18',
      'message-circle': 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z',
      'award': 'm15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526|M6.0 8.0a6.0 6.0 0 1 0 12.0 0a6.0 6.0 0 1 0 -12.0 0',
      'badge-check': 'M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z|m9 12 2 2 4-4',
      'clock': 'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0|M12 6 L12 12 L16 14',
      'map-pin': 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0|M9.0 10.0a3.0 3.0 0 1 0 6.0 0a3.0 3.0 0 1 0 -6.0 0',
      'wand-sparkles': 'm21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72|m14 7 3 3|M5 6v4|M19 14v4|M10 2v2|M7 8H3|M21 16h-4|M11 3H9',
      'mouse-pointer-click': 'M14 4.1 12 6|m5.1 8-2.9-.8|m6 12-1.9 2|M7.2 2.2 8 5.1|M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z',
      'layers': 'm12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z|m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65|m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65',
      'rocket': 'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z|m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z|M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0|M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5',
      'hammer': 'm15 12-8.373 8.373a1 1 0 1 1-3-3L12 9|m18 15 4-4|m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5',
      'target': 'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0|M6.0 12.0a6.0 6.0 0 1 0 12.0 0a6.0 6.0 0 1 0 -12.0 0|M10.0 12.0a2.0 2.0 0 1 0 4.0 0a2.0 2.0 0 1 0 -4.0 0',
    };
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg } = threeKit(r);
    const ligne = p.disposition === 'ligne', W = r.clientWidth || 480, H = r.clientHeight || 270, asp = W / H;
    const R = realiste({ sol: ligne ? +p.y - 1.05 : -2.1, ombre: ligne ? .28 : .12, tourne: (+p.lumiere || 0) * Math.PI / 180 });
    const D = span(r, tl, 3.5), list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
    const ids = list(p.icones), labels = list(p.labels), n = ids.length, A = +p.rose - 1, tF = +p.fusion;
    // Vertical (9:16) : caméra reculée (z 6 → 10,7) et emplacements resserrés en x (×0,5), étirés en y (×1,7) pour occuper la hauteur
    const por = asp < 1, camZ = por ? 6 / Math.sqrt(asp / (16 / 9)) : 6, kx = por ? .5 : 1, ky = por ? 1.7 : 1, visW = 2 * Math.tan(20 * Math.PI / 180) * camZ * asp;
    // Emplacements « autour » : coins et bords, le centre (bande du titre) reste libre
    const SLOTS = [[-2.75, .95, .2, 1.05], [2.7, -.95, 0, 1.1], [2.55, 1.15, -.5, .88], [-2.55, -1.1, -.3, .92], [-1.05, 1.6, -.9, .7], [1.1, -1.65, -.7, .72]];
    if (p.zone === 'droite') SLOTS.splice(0, 6, [2.75, 1.2, .1, 1], [2.95, -.15, -.4, .85], [2.6, -1.35, 0, .95], [1.55, 1.65, -.8, .7], [1.7, -1.75, -.7, .68], [3.1, .55, -1.2, .6]);
    const step = Math.min(1.8, visW * .88 / Math.max(n, 1));
    const icon = (id, fg) => (c, w) => {
      c.save(); const s = w * .58 / 24; c.translate(w * .21, w * .21); c.scale(s, s);
      c.strokeStyle = fg; c.lineWidth = 2.1; c.lineCap = 'round'; c.lineJoin = 'round';
      (ICONS[id] || ICONS.sparkles).split('|').forEach(d => c.stroke(new Path2D(d))); c.restore();
    };
    const tile = (id, rose, size) => {
      const g = new THREE.Group(), Wd = .9, Dp = .3;
      g.add(slab(Wd, Wd, Dp, .22, rose ? mats.accent() : mats.card()));
      const pic = face(Wd, Wd, c => icon(id, rose ? '#fff' : T('--accent'))(c, Wd), 300);
      pic.position.z = Dp / 2 + .002; g.add(pic);
      g.scale.setScalar(size); scene.add(g);
      return g;
    };
    const items = ids.map((id, i) => {
      const g = tile(id, i === A, ligne ? .85 : SLOTS[i % 6][3]), it = { g };
      it.home = ligne ? [(i - (n - 1) / 2) * step, +p.y, 0] : [SLOTS[i % 6][0] * kx, SLOTS[i % 6][1] * ky, SLOTS[i % 6][2]];
      it.t0 = .1 + i * .12; it.base = g.scale.x; it.i = i; it.sens = it.home[0] < 0 ? -1 : 1;
      if (ligne && labels[i]) {
        it.lab = face(1.8, .32, c => { c.font = font('--font-body', 500, .16); c.fillStyle = T('--text'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(labels[i], .9, .16); }, 320);
        scene.add(it.lab);
      }
      return it;
    });
    let fus = null, fusLab = null;
    if (tF) {
      fus = { g: tile(p.iconefin, true, 1.25) };
      if (p.labelfin) { fusLab = face(2, .4, c => { c.font = font('--font-title', 800, .26); c.fillStyle = T('--accent'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.labelfin, 1, .2); }, 320); scene.add(fusLab); }
    }
    const pose = t => {
      const out = seg(t, D - .55, .55, M.easeOut), f = tF ? seg(t, tF, .8, M.easeIn) : 0;
      items.forEach(it => {
        const [hx, hy, hz] = it.home, a = seg(t, it.t0, .75, 'back.out(1.6)'), a2 = seg(t, it.t0, .6, M.easeIn);
        let x = hx * (1 + (1 - a2) * .35), y = hy + (1 - a2) * -.6 + Math.sin(t * 1.3 + it.i * 1.7) * .06, z = hz - (1 - a2) * 3;
        x += out * it.sens * 2.5; y += out * (hy >= 0 ? 1 : -1) * .8; z += out * 1.5;
        x = x * (1 - f); y = y + (+p.y - y) * f;
        it.g.position.set(x, y, z);
        it.g.rotation.set(.18 + Math.sin(t * .9 + it.i) * .07, -it.sens * .38 * (1 - f) + Math.sin(t * .7 + it.i * 2) * .1, (1 - a) * it.sens * 1.4);
        it.g.scale.setScalar(Math.max(.001, it.base * a * (1 - out * .7) * (1 - f)));
        if (it.lab) { it.lab.position.set(x, y - .7, z + .3); it.lab.material.opacity = seg(t, it.t0 + .25, .4, M.easeIn) * (1 - out) * (1 - f); }
      });
      if (fus) {
        const b = seg(t, tF + .55, .8, 'back.out(1.6)');
        fus.g.position.set(0, +p.y + Math.sin(t * 1.3) * .05 + (fusLab ? .15 : 0), 0);
        fus.g.rotation.set(.12, Math.sin(t * .8) * .2 + (1 - b) * 2.4, 0);
        fus.g.scale.setScalar(Math.max(.001, 1.25 * b * (1 - out)));
        if (fusLab) { fusLab.position.set(0, +p.y - .72, .2); fusLab.material.opacity = seg(t, tF + .8, .4, M.easeIn) * (1 - out); }
      }
      cam.position.set(Math.sin(t * .35) * .2, .1 + Math.sin(t * .5) * .05, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { R.render(pose, o.t); } }, 0);
    R.render(pose, 0);
  },
}));
