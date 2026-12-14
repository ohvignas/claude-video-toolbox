// Fond studio 3D : cyclo de studio photo (sol qui remonte en arrondi vers le mur) en Three.js.
// Entrée : les lumières s'allument (flaque de lumière clé, halo d'accent sur le mur, HDRI : 0 → 100 %, M.dur, M.easeIn),
// la caméra descend de 0,3. Vie : la flaque glisse de ±0,8 (période 9 s), le halo de ±0,7 (7 s), le lavage du mur de ±0,9 (8 s) ; travelling avant
// de 0,15 unité/s (au plus 0,9) et léger arc latéral (±0,4, période 12 s) ; en 9:16 la caméra recule à 10.
// Sortie : les lumières baissent à 50 % (M.easeOut). Rendu tone mapping Neutral, matériau mat tramé (pas de bandes).
// Style sombre : clair-obscur (flaque de lumière, coins noirs) ; style clair : studio blanc high-key (HDRI plein, clé douce).
MotionLib.register('fond-studio-3d', ({ threeKit, span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond studio 3D', duree: 8,
  use: 'Fond de studio photo (cyclo) sous des objets 3D ou un titre',
  desc: 'Cyclo Three.js couleur surface : flaque de lumière douce sur le sol qui glisse de ±0,8 (9 s), halo d\'accent sur le mur qui glisse de ±0,7 (7 s), remplissage HDRI de studio ; allumage M.dur, travelling avant 0,15 u/s (≤ 0,9), arc latéral ±0,4 ; sortie à 50 %.',
  params: { teinte: 'surface', accent: 'accent' },
  three: true, html: '<div class="fd"></div><canvas></canvas><i class="st-vg"></i>',
  build(r, tl, _T, p, M) {
    const { THREE, scene, cam, ren, draw, col } = threeKit(r);
    scene.traverse(o => { if (o.isPointLight) o.intensity = 0; if (o.isAmbientLight) o.intensity = .1 * Math.PI; });
    ren.toneMapping = THREE.NeutralToneMapping;
    // Profil du cyclo : sol (z de 12 à 0), quart de cercle (rayon 2), mur vertical
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push(new THREE.Vector2(12 - i * .5, -1.6));
    for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI / 2; pts.push(new THREE.Vector2(-2 * Math.sin(a), -1.6 + 2 * (1 - Math.cos(a)))); }
    for (let i = 1; i <= 14; i++) pts.push(new THREE.Vector2(-2, .4 + i));
    // Bande de 28 de large dont chaque rangée de sommets suit le profil
    const geo = new THREE.PlaneGeometry(28, 1, 1, pts.length - 1), pos = geo.attributes.position;
    for (let j = 0; j < pts.length; j++) for (let i = 0; i < 2; i++) { const k = j * 2 + i, q = pts[pts.length - 1 - j]; pos.setXYZ(k, i ? 14 : -14, q.y, q.x); }
    geo.computeVertexNormals();
    const clair = fondClair();
    // Style sombre : cyclo teinté vers le fond (30 %) pour que les coins tombent au noir du style ; style clair : surface pure
    const tint = col('--' + p.teinte); if (!clair) tint.lerp(col('--bg'), .3);
    const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: .92, side: THREE.DoubleSide, dithering: true });
    scene.add(new THREE.Mesh(geo, mat));
    // Remplissage : photo de studio HDRI (MotionLib.precharger) en environnement, très bas ; sinon l'ambiante suffit
    const hdri = window.MotionLib.hdri;
    if (hdri) {
      hdri.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromEquirectangular(hdri).texture; pm.dispose();
      scene.traverse(o => { if (o.isAmbientLight) o.intensity = 0; });
    }
    // Éclairage de cyclo : un lavage large (projecteur doux face au mur) éclaire le mur, plus fort au centre et en haut, et rase le sol ;
    // la clé, serrée, tombe à pic et pose une flaque sur le sol qui s'éteint avant les bords ; le fond d'accent, posé au sol,
    // dessine un halo derrière le sujet. Mur (normale vers la caméra) et sol (normale vers le haut) reçoivent des lumières
    // différentes : l'arrondi se lit comme un dégradé continu entre les deux.
    const spot = (c, a, pen, x, y, z, tx, ty, tz) => { const l = new THREE.SpotLight(c, 0, 0, a, pen, 0); l.position.set(x, y, z); l.target.position.set(tx, ty, tz); scene.add(l, l.target); return l; };
    const wash = spot(0xffffff, .62, 1, 0, 2.4, 9, 0, 1.6, -2);
    const key = spot(0xffffff, clair ? .42 : .3, .85, 0, 8, 1.2, 0, -1.6, .9);
    const back = spot(col('--' + p.accent), .5, 1, 0, -1.4, 4.5, 0, .2, -2);
    // Style clair, 16:9 : douche large au-dessus de la caméra qui couvre le sol proche jusqu'aux bords (pas de coin gris en bas du cadre) ;
    // en 9:16 le cadre étroit ne voit pas ces bords, la lumière de ciel suffit
    const fill = spot(0xffffff, 1.05, 1, 0, 9, 11, 0, -1.6, 4);
    // Style sombre : clair-obscur (mur dans la pénombre, flaque, coins au noir du style) ; style clair : high-key (mur blanc, HDRI, flaque douce)
    const L = clair ? { wash: 1.1, key: 1.2, back: .9, env: .18, hemi: cam.aspect < 1 ? 1.1 : .9, fill: cam.aspect < 1 ? 0 : .45 } : { wash: 3, key: 4, back: 2.4, env: .05, hemi: 0, fill: 0 };
    // Style clair : lumière de ciel blanche (le sol près de la caméra, hors des projecteurs, ne tombe pas au gris) et vignette légère
    const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0); scene.add(hemi);
    r.querySelector('.st-vg').style.setProperty('--vgk', clair ? '.1' : '.45');
    // Vertical (9:16) : caméra reculée (÷ √aspect, 7,5 → 10 en 9:16) pour garder mur, arrondi et sol dans le cadre étroit
    const D = span(r, tl, 8), dolly = Math.min(.9, .15 * D), z0 = 7.5 / Math.sqrt(Math.min(1, cam.aspect));
    vie(tl, D, (t, e) => {
      scene.environmentIntensity = L.env * e;
      wash.intensity = L.wash * Math.PI * e; hemi.intensity = L.hemi * e; fill.intensity = L.fill * Math.PI * e; key.intensity = L.key * Math.PI * e; back.intensity = L.back * Math.PI * e;
      // La flaque de lumière glisse de ±0,8 (période 9 s), le halo de ±0,7 (7 s), le lavage du mur de ±0,9 (8 s) : le studio vit même caméra presque immobile
      key.target.position.x = .8 * Math.sin(2 * Math.PI * t / 9); wash.target.position.x = .9 * Math.sin(2 * Math.PI * t / 8 + 2); back.target.position.x = -.7 * Math.sin(2 * Math.PI * t / 7 + 1);
      cam.position.set(.4 * Math.sin(2 * Math.PI * t / 12), .6 + .3 * (1 - Math.min(1, e + (t > D / 2 ? 1 : 0))), z0 - dolly * t / D);
      cam.lookAt(0, 0, -1); draw();
    }, { M, fin: .5 });
  },
}));
