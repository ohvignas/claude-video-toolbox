// Fond studio 3D : cyclo de studio photo (sol qui remonte en arrondi vers le mur) en Three.js.
// Entrée : les lumières s'allument (flaque de lumière clé, halo d'accent sur le mur, HDRI : 0 → 100 %, M.dur, M.easeIn),
// la caméra descend de 0,3. Vie : la flaque glisse de ±0,8 (période 9 s), le halo de ±0,7 (7 s) ; travelling avant
// de 0,15 unité/s (au plus 0,9) et léger arc latéral (±0,25, période 12 s).
// Sortie : les lumières baissent à 50 % (M.easeOut). Rendu tone mapping Neutral, matériau mat tramé (pas de bandes).
// Style sombre : clair-obscur (flaque de lumière, coins noirs) ; style clair : studio blanc high-key (HDRI plein, clé douce).
MotionLib.register('fond-studio-3d', ({ threeKit, span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond studio 3D', duree: 8,
  use: 'Fond de studio photo (cyclo) sous des objets 3D ou un titre',
  desc: 'Cyclo Three.js couleur surface : flaque de lumière douce sur le sol qui glisse de ±0,8 (9 s), halo d\'accent sur le mur qui glisse de ±0,7 (7 s), remplissage HDRI de studio ; allumage M.dur, travelling avant 0,15 u/s (≤ 0,9), arc latéral ±0,25 ; sortie à 50 %.',
  params: { teinte: 'surface', accent: 'accent' },
  three: true, html: '<div class="fd"></div><canvas></canvas>',
  build(r, tl, _T, p, M) {
    const { THREE, scene, cam, ren, draw, col } = threeKit(r);
    scene.traverse(o => { if (o.isPointLight) o.intensity = 0; if (o.isAmbientLight) o.intensity = .1 * Math.PI; });
    ren.toneMapping = THREE.NeutralToneMapping;
    // Profil du cyclo : sol (z de 6 à 0), quart de cercle (rayon 2), mur vertical
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector2(6 - i * .5, -1.6));
    for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI / 2; pts.push(new THREE.Vector2(-2 * Math.sin(a), -1.6 + 2 * (1 - Math.cos(a)))); }
    for (let i = 1; i <= 14; i++) pts.push(new THREE.Vector2(-2, .4 + i));
    // Bande de 28 de large dont chaque rangée de sommets suit le profil
    const geo = new THREE.PlaneGeometry(28, 1, 1, pts.length - 1), pos = geo.attributes.position;
    for (let j = 0; j < pts.length; j++) for (let i = 0; i < 2; i++) { const k = j * 2 + i, q = pts[pts.length - 1 - j]; pos.setXYZ(k, i ? 14 : -14, q.y, q.x); }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: col('--' + p.teinte), roughness: .92, side: THREE.DoubleSide, dithering: true });
    scene.add(new THREE.Mesh(geo, mat));
    // Remplissage : photo de studio HDRI (MotionLib.precharger) en environnement, très bas ; sinon l'ambiante suffit
    const hdri = window.MotionLib.hdri;
    if (hdri) {
      hdri.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromEquirectangular(hdri).texture; pm.dispose();
      scene.traverse(o => { if (o.isAmbientLight) o.intensity = 0; });
    }
    // Clé : projecteur doux (penumbra 1) qui pose une flaque de lumière sur le sol devant l'arrondi ;
    // fond : projecteur d'accent posé au sol, braqué sur le mur, qui dessine un halo doux derrière le sujet (lumière de fond de studio)
    const key = new THREE.SpotLight(0xffffff, 0, 0, .55, 1, 0); key.position.set(0, 9, 3.5); key.target.position.set(0, -1.6, -.2);
    const back = new THREE.SpotLight(col('--' + p.accent), 0, 0, .5, 1, 0); back.position.set(0, -1.4, 4.5); back.target.position.set(0, .2, -2);
    scene.add(key, key.target, back, back.target);
    // Style sombre : studio en clair-obscur (flaque de lumière, coins noirs) ; style clair : studio blanc high-key (HDRI plein, clé douce)
    const L = fondClair() ? { key: 3, back: 1.1, env: .8 } : { key: 7, back: 2.6, env: .12 };
    const D = span(r, tl, 8), dolly = Math.min(.9, .15 * D);
    vie(tl, D, (t, e) => {
      scene.environmentIntensity = L.env * e;
      key.intensity = L.key * Math.PI * e; back.intensity = L.back * Math.PI * e;
      // La flaque de lumière glisse de ±0,8 (période 9 s), le halo de ±0,7 (7 s) : le studio vit même caméra presque immobile
      key.target.position.x = .8 * Math.sin(2 * Math.PI * t / 9); back.target.position.x = -.7 * Math.sin(2 * Math.PI * t / 7 + 1);
      cam.position.set(.25 * Math.sin(2 * Math.PI * t / 12), .6 + .3 * (1 - Math.min(1, e + (t > D / 2 ? 1 : 0))), 7.5 - dolly * t / D);
      cam.lookAt(0, 0, -1); draw();
    }, { M, fin: .5 });
  },
}));
