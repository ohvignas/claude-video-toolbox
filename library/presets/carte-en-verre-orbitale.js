// Carte en verre orbitale : une carte de verre fumé portant un écran d'appli généré (titre, chiffre clé, courbe, lignes) flotte devant
// des formes laquées floues ; la caméra tourne autour d'elle puis se pose de face (Three.js, rendu réaliste : HDRI, ombre douce, flou de mouvement).
// Entrée : orbite de 1,4 rad → 0 et hauteur de caméra 1,5 → 0,15 (au plus 2 s, M.easeIn). Vie : la carte flotte (±0,05, période 3 s) et se balance
// (±0,06 rad), les formes laquées derrière dérivent, la caméra respire (±0,15). Sortie : la carte bascule de 0,5 rad et file vers le haut (+2,2, M.easeOut).
// 9:16 : caméra reculée pour tenir la carte (3,4 de large) dans la largeur ; capture d'écran réelle : voir `image`.
MotionLib.register('carte-en-verre-orbitale', ({ span, threeKit }) => ({
  cat: 'Objets 3D', name: 'Carte en verre orbitale', duree: 5,
  use: 'Présenter un écran d\'appli, un chiffre clé, un tableau de bord',
  desc: 'Carte de verre fumé 3,4 × 2,1 × 0,12 (coins 0,18) avec écran généré (titre ≥ corps 0,1, chiffre clé 0,62 en accent clair, courbe, trois lignes), liseré lumineux de la couleur choisie ; la caméra orbite de 1,4 rad → 0 en ≤ 2 s (M.easeIn) puis se pose de face ; carte qui flotte ±0,05 et se balance ±0,06 rad ; formes laquées floues derrière ; sortie : bascule 0,5 rad et envol de 2,2 (M.easeOut). Rendu réaliste.',
  params: { titre: 'Ventes du mois', chiffre: '+68%', couleur: 'accent', orbite: 1.4, lumiere: 160 },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, blobs, seg } = threeKit(r);
    const rendu = realiste({ sol: -1.5, ombre: .35, tourne: (+p.lumiere || 0) * Math.PI / 180 });
    const W = r.clientWidth || 480, H = r.clientHeight || 270, D = span(r, tl, 5), CW = 3.4, CH = 2.1, col = '--' + p.couleur;
    const g = new THREE.Group(); scene.add(g);
    // Formes laquées derrière la carte : leur flou à travers le verre fait le glassmorphisme
    const halo = blobs({ spread: W < H ? .85 : 1.25, size: W < H ? .6 : .8, z: -1.3 });
    g.add(slab(CW + .06, CH + .06, .1, .2, new THREE.MeshBasicMaterial({ color: T(col), toneMapped: false })));
    g.children[0].position.z = -.05;
    g.add(slab(CW, CH, .12, .18, mats.card()));
    const ecran = face(CW - .3, CH - .3, c => {
      const w = CW - .3, h = CH - .3;
      c.fillStyle = T('--' + p.couleur); c.beginPath(); c.roundRect(0, 0, .22, .22, .06); c.fill();
      c.font = font('--font-body', 600, .12); c.fillStyle = T('--muted'); c.textBaseline = 'middle'; c.fillText(p.titre, .34, .11);
      c.font = font('--font-title', 800, .62); c.fillStyle = T('--accent-light'); c.textBaseline = 'alphabetic'; c.fillText(p.chiffre, 0, .98);
      // Courbe : sparkline en pente douce, aire dégradée dessous
      const pts = [.9, .78, .84, .62, .7, .46, .5, .3, .34, .12], x0 = w * .52, xw = w * .48, y0 = .3, yh = .78;
      c.strokeStyle = T('--' + p.couleur); c.lineWidth = .045; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      pts.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](x0 + xw * i / 9, y0 + yh * v * .9)); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.16)';
      [1.2, 1.46, 1.72].forEach((y, i) => { c.beginPath(); c.roundRect(0, y, w * (.82 - i * .22), .1, .05); c.fill(); });
    }, 300);
    ecran.position.set(0, 0, .063); g.add(ecran);
    const camZ = Math.max(6, (CW * 1.3) / (2 * Math.tan(20 * Math.PI / 180) * (W / H))), dIn = Math.min(2, D * .4), dOut = Math.min(.6, D / 6);
    const pose = t => {
      const e = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut), a = (1 - e) * (+p.orbite || 0);
      cam.position.set(Math.sin(a) * camZ + Math.sin(t * .5) * .15, (1 - e) * 1.5 + .15 + Math.sin(t * .7) * .05, Math.cos(a) * camZ); cam.lookAt(0, 0, 0);
      halo(t);
      g.position.y = Math.sin(2 * Math.PI * t / 3) * .05 + z * 2.2; g.rotation.x = -z * .5 + Math.sin(t * .8) * .03; g.rotation.y = Math.sin(t * .6) * .06;
      g.scale.setScalar(Math.max(.001, e * .15 + .85 - z * .3));
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
