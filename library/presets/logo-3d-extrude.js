// Logo 3D extrudé : la forme du logo du style est extrudée en volume (tranches empilées), tournée dans un studio réaliste (Three.js).
// Extrusion : la silhouette (canal alpha du logo, après détourage d'un fond blanc) est empilée en 40 tranches de métal d'accent
// sur la profondeur choisie, la face avant porte le logo en couleurs : marche pour n'importe quel PNG/SVG, sans lire de vecteur
// (un .svg est rastérisé à 1024 px). Entrée : le logo tourne d'un tour (M.easeIn, 1,6 s au plus) en grossissant ×0,3 → 1.
// Vie : balancier ±0,6 rad (période 6 s) qui montre l'épaisseur, léger tangage ±0,08, flottement ±0,04. Sortie : demi-tour et rétrécissement (M.easeOut).
// 9:16 : caméra reculée pour garder le logo entier dans la largeur.
MotionLib.register('logo-3d-extrude', ({ span, threeKit, logo }) => ({
  cat: 'Logo & marque', name: 'Logo 3D extrudé', duree: 4.5,
  use: 'Intro de marque : le logo en volume, qui tourne et accroche la lumière',
  desc: 'Silhouette du logo du style extrudée en 40 tranches de métal d\'accent sur 0,5 de profondeur (réglable), face avant en couleurs ; arrive en tournant d\'un tour en ≤ 1,6 s (M.easeIn) et ×0,3 → 1 ; balancier ±0,6 rad (6 s), tangage ±0,08 ; sortie : demi-tour et rétrécissement (M.easeOut). Marche avec tout PNG ou SVG (silhouette par la transparence, fond blanc détouré). Rendu réaliste (HDRI, ombre douce).',
  params: { profondeur: .5, tours: 1, lumiere: 160 },
  three: true, html: '<canvas></canvas>',
  build(r, tl, _T, p, M) {
    const { THREE, scene, cam, realiste, col, seg } = threeKit(r);
    const rendu = realiste({ sol: -1.6, tourne: (+p.lumiere || 0) * Math.PI / 180 });
    const l = logo.get(), W = r.clientWidth || 480, H = r.clientHeight || 270, D = span(r, tl, 4.5);
    const ratio = l ? l.ratio : 1, LH = Math.min(2.1, 3.3 / ratio), LW = LH * ratio, depth = Math.max(.05, +p.profondeur || .5), N = 40;
    const tex = c => Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
    // Silhouette blanche (alpha du logo) pour les tranches
    const sil = document.createElement('canvas'); sil.width = l ? l.canvas.width : 4; sil.height = l ? l.canvas.height : 4;
    const sc = sil.getContext('2d'); if (l) { sc.drawImage(l.canvas, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#fff'; sc.fillRect(0, 0, sil.width, sil.height); }
    const side = new THREE.MeshPhysicalMaterial({ color: col('--accent'), metalness: 1, roughness: .28, clearcoat: .6, map: tex(sil), alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(LW, LH), g = new THREE.Group(); scene.add(g);
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(geo, side); m.position.z = -depth * i / (N - 1); g.add(m); }
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: l ? tex(l.canvas) : null, alphaTest: .35, alphaToCoverage: true, roughness: .35, metalness: .15, side: THREE.DoubleSide }));
    front.position.z = .004; g.add(front);
    g.position.z = depth / 2;
    const camZ = Math.max(6.4, (LW * 1.6) / (2 * Math.tan(20 * Math.PI / 180) * (W / H))), dIn = Math.min(1.6, D * .35), dOut = Math.min(.6, D / 5);
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut);
      g.scale.setScalar(Math.max(.001, (.3 + .7 * a) * (1 - z * .85)));
      g.rotation.y = (1 - a) * Math.PI * 2 * (+p.tours || 1) + Math.sin(2 * Math.PI * t / 6) * .6 * a + z * Math.PI / 2;
      g.rotation.x = Math.sin(t * 1.1) * .08; g.position.y = Math.sin(t * 1.5) * .04 + .1;
      cam.position.set(0, .1, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
