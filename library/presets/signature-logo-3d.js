// Signature logo 3D : le logo du style devient un objet laqué épais qui arrive en tournant dans un studio (Three.js, rendu réaliste :
// HDRI, ombre douce, flou de mouvement), cerclé de chrome ; le nom s'écrit lettre à lettre dessous.
// Entrée : le logo tourne d'un tour (−2π → 0) en grossissant ×0 → 1 (1,2 s au plus, ressort back.out(1.6)) ; l'anneau chrome grandit (M.easeIn) ;
// le nom s'écrit à 0,045 s par lettre. Vie : les reflets du studio glissent (lacet ±0,35 rad, période 7 s), le logo flotte de ±0,05.
// Sortie : le logo rétrécit, le nom s'efface en descendant de 0,3 (M.easeOut). Icône sans transparence : le logo est la face d'une tuile
// chromée ; logo transparent (marque seule) : il est posé sur une tuile de verre. 9:16 : caméra reculée pour tenir dans la largeur.
MotionLib.register('signature-logo-3d', ({ span, threeKit, logo }) => ({
  cat: 'Logo & marque', name: 'Signature logo 3D', duree: 4.2,
  use: 'Fin de vidéo, signature, intro de marque en version premium',
  desc: 'Logo du style en tuile laquée de 0,34 d\'épaisseur (1,35 de haut ; verre sous une marque transparente, chrome autour d\'une icône) qui arrive en tournant d\'un tour en ≤ 1,2 s (back.out(1.6)), anneau chrome ×0 → 1 (M.easeIn), nom (corps 0,34) écrit à 0,045 s/lettre ; lacet ±0,35 rad (7 s), flottement ±0,05 ; sortie : rétrécissement et nom qui descend de 0,3 (M.easeOut). Rendu réaliste (HDRI, ombre, flou de mouvement).',
  params: { nom: 'Votre marque', lumiere: 200 },
  signature: { ease: 'back.out(1.6)', raison: 'Le logo se pose comme un objet qui rebondit : un léger dépassement, puis il s\'immobilise.' },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg } = threeKit(r);
    const rendu = realiste({ sol: -1.45, tourne: (+p.lumiere || 0) * Math.PI / 180 });
    const l = logo.get(), W = r.clientWidth || 480, H = r.clientHeight || 270, D = span(r, tl, 4.2), NAME = String(p.nom);
    const ratio = l ? l.ratio : 1, plein = !l || l.fill > .85, LH = 1.35, LW = Math.min(2.6, LH * ratio);
    const g = new THREE.Group(); g.position.y = .42; scene.add(g);
    const pw = plein ? LW : Math.max(1.5, LW * 1.25), ph = plein ? LH : Math.max(1.5, LH * 1.25);
    g.add(slab(pw, ph, .34, plein ? Math.min(pw, ph) * (l ? l.rayon : .2) : .3, plein ? mats.chrome() : mats.card()));
    const lg = face(plein ? pw : LW, plein ? ph : LH, c => { if (l) c.drawImage(l.canvas, 0, 0, plein ? pw : LW, plein ? ph : LH); }, 300);
    lg.position.z = .172; g.add(lg);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(pw, ph) * .78, .03, 16, 96), mats.chrome()); ring.position.set(0, .42, -.2); scene.add(ring);
    const mc = document.createElement('canvas').getContext('2d'); mc.font = font('--font-title', 800, 100);
    const nameW = mc.measureText(NAME).width / 100 * .34;
    const nm = face(Math.max(2, nameW + .4), .6, (c, n = 0) => {
      c.font = font('--font-title', 800, .34); c.textAlign = 'left'; c.textBaseline = 'middle';
      const w = c.measureText(NAME).width; c.fillStyle = T('--text'); c.fillText(NAME.slice(0, n), (Math.max(2, nameW + .4)) / 2 - w / 2, .3);
    }, 300);
    const NY = .42 - Math.max(pw, ph) * .78 - .3; nm.position.y = NY; scene.add(nm);
    // Caméra : la plus large des deux (logo + anneau, nom) tient dans la largeur visible
    const need = Math.max(Math.max(pw, ph) * 1.7, nameW + .6), camZ = Math.max(6, need / (2 * Math.tan(20 * Math.PI / 180) * (W / H)));
    const dIn = Math.min(1.2, D * .3), dOut = Math.min(.5, D / 6), CPS = .045; let last = -1;
    const pose = t => {
      const a = seg(t, 0, dIn, 'back.out(1.6)'), z = seg(t, D - dOut, dOut, M.easeOut);
      const n = Math.max(0, Math.min(NAME.length, Math.floor((t - dIn * .75) / CPS)));
      if (n !== last) { last = n; nm.userData.update(n); }
      g.scale.setScalar(Math.max(.001, a * (1 - z)));
      g.rotation.y = (1 - a) * -Math.PI * 2 + Math.sin(2 * Math.PI * t / 7) * .35; g.rotation.x = Math.sin(t * 1.2) * .08;
      g.position.y = .42 + Math.sin(t * 1.6) * .05;
      ring.scale.setScalar(Math.max(.001, seg(t, .3, 1, M.easeIn) * (1 - z))); ring.rotation.set(Math.sin(t * .8) * .25, Math.sin(t * .6) * .3, 0);
      nm.material.opacity = Math.min(1, seg(t, dIn * .7, .2, M.easeIn)) * (1 - z); nm.position.y = NY - z * .3;
      cam.position.set(0, 0, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
