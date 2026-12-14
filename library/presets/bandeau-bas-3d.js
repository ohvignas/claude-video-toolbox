// Bandeau bas 3D : « lower third » en verre laqué qui glisse en perspective dans un studio (Three.js, rendu réaliste : ombre douce, flou de mouvement).
// Entrée : le bandeau glisse depuis la gauche (−5 → 0) en pivotant de 0,9 rad à 0,22 rad (0,9 s au plus, M.easeIn) ; la pastille d'avatar fait presque un tour sur elle-même (−6 rad → 0) ;
// la barre d'accent en relief se déroule (0,8 s, M.easeIn, après 0,45 s).
// Vie : le bandeau flotte (±0,03 en hauteur, ±0,04 rad en lacet), l'avatar oscille de ±0,35 rad (période 4,2 s), la caméra reste fixe.
// Sortie : le bandeau repart à droite (+6) en pivotant (+0,5 rad, M.easeOut, 0,5 s). 9:16 : bandeau centré aux deux tiers de la hauteur, caméra reculée pour le garder entier.
MotionLib.register('bandeau-bas-3d', ({ span, threeKit, fondClair }) => ({
  cat: 'Bandeaux', name: 'Bandeau bas 3D', duree: 4.5,
  use: 'Présenter un intervenant en version premium : nom et fonction en bas d\'écran',
  desc: 'Bandeau en verre laqué 3,5 × 0,95 (rendu réaliste : HDRI, ombre douce, flou de mouvement) qui glisse de la gauche en perspective (0,9 s, M.easeIn) ; pastille d\'avatar laquée cerclée de chrome qui tourne sur elle-même, nom (corps 0,24, réduit si le nom est long) et fonction (0,15), barre d\'accent en relief qui se déroule (0,8 s) ; flottement ±0,03, avatar ±0,35 rad ; sortie : glissement à droite (M.easeOut). 9:16 : centré à 2/3 de la hauteur, caméra reculée.',
  params: { nom: 'Camille Durand', titre: 'Réalisatrice, studio Lumen', initiales: '', lumiere: 200 },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg, col } = threeKit(r);
    const rendu = realiste({ tourne: (+p.lumiere || 0) * Math.PI / 180 });   // lumiere = angle du studio en degrés
    const D = span(r, tl, 4.5), W = r.clientWidth || 480, H = r.clientHeight || 270, por = W < H;
    const ini = String(p.initiales || String(p.nom).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('')).toUpperCase().slice(0, 3);
    const g = new THREE.Group(); scene.add(g);
    g.add(slab(3.5, .95, .22, .3, mats.card()));
    // Fond clair : le verre blanc se perd sur le fond ; un cadre sombre (couleur du texte) en fait un bandeau net
    if (fondClair()) { const cadre = slab(3.58, 1.03, .2, .34, new THREE.MeshStandardMaterial({ color: col('--text'), roughness: .5 })); cadre.position.z = -.02; g.add(cadre); }
    const av = new THREE.Group(); av.position.set(-1.25, 0, .16); g.add(av);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .14, 48), mats.accent()); disc.rotation.x = Math.PI / 2; av.add(disc);
    av.add(new THREE.Mesh(new THREE.TorusGeometry(.32, .035, 16, 64), mats.chrome()));
    const iniF = face(.5, .5, c => { c.font = font('--font-title', 800, .2); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ini, .25, .26); });
    iniF.position.z = .072; av.add(iniF);
    // Nom : corps 0,24 réduit pour tenir dans 2,3 de large
    const mc = document.createElement('canvas').getContext('2d'); mc.font = font('--font-title', 800, 100);
    const fsN = Math.min(.24, 2.3 / Math.max(.01, mc.measureText(p.nom).width / 100)), fsT = Math.min(.15, 2.3 / Math.max(.01, (mc.font = font('--font-body', 500, 100), mc.measureText(p.titre).width / 100)));
    const txt = face(2.4, .8, c => {
      c.textBaseline = 'middle';
      c.font = font('--font-title', 800, fsN); c.fillStyle = T('--text'); c.fillText(p.nom, 0, .28);
      c.font = font('--font-body', 500, fsT); c.fillStyle = T('--muted'); c.fillText(p.titre, 0, .55);
    });
    txt.position.set(.38, .06, .112); g.add(txt);
    const barGeo = new THREE.RoundedBoxGeometry(1.5, .055, .06, 2, .02); barGeo.translate(.75, 0, 0);
    const bar = new THREE.Mesh(barGeo, mats.accent()); bar.position.set(-.82, -.37, .13); g.add(bar);

    // Caméra : le bandeau (3,5 + marge) tient dans la largeur visible, fov vertical 40°
    const camZ = Math.max(4.6, 3.9 / (2 * Math.tan(20 * Math.PI / 180) * (W / H))), halfH = Math.tan(20 * Math.PI / 180) * camZ;
    const x0 = por ? 0 : -.9, y0 = por ? -.34 * halfH : -1.0;
    const dIn = Math.min(.9, D / 4), dOut = Math.min(.5, D / 6);
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut), b = seg(t, .45, .8, M.easeIn);
      g.position.set(x0 - (1 - a) * 5 + z * 6, y0 + Math.sin(t * 1.3) * .03, 0);
      g.rotation.y = (1 - a) * .9 + .22 + Math.sin(t * .7) * .04 + z * .5;
      g.rotation.x = -.06;
      av.rotation.y = (1 - a) * -6 + Math.sin(2 * Math.PI * t / 4.2) * .35;
      bar.scale.x = Math.max(.001, b);
      cam.position.set(0, 0, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
