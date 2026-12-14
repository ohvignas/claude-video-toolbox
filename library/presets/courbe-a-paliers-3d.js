// Courbe à paliers 3D : un tube lumineux en relief pousse au-dessus d'une plaque de verre ; sa couleur change par paliers (gris, jaune, vert, accent), une perle brillante mène la courbe
// et le compteur monte jusqu'à « max » (Three.js, rendu réaliste avec ombre douce et flou de mouvement).
// Entrée : la plaque se redresse (inclinaison 0,5 rad → 0, échelle 0,85 → 1, M.dur × 1,3, M.easeIn). Vie : le tube se trace en 3 s au plus (65 % linéaire + 35 % M.easeIn), la perle pulse (période 0,7 s),
// le groupe dérive (±0,08 rad). Sortie : la plaque s'éloigne et s'efface en 0,5 s (M.easeOut). 9:16 : plaque 3,8 × 4,6 et caméra reculée.
MotionLib.register('courbe-a-paliers-3d', ({ span, threeKit }) => ({
  cat: 'Données', name: 'Courbe à paliers 3D', duree: 5,
  use: 'Croissance d\'une chaîne, de vues, de revenus, en version premium',
  desc: 'Plaque de verre (6 × 3,2 ; 3,8 × 4,6 en 9:16) et tube lumineux de 0,065 de rayon tracé en 3 s au plus (65 % linéaire, 35 % M.easeIn) ; couleur par palier (4 variables du style, réglables : teintes) ; perle qui mène la courbe et pulse (0,7 s) ; mot d\'état de 0,22 et valeur de 0,46 (≥ --texte-min, séparateur français) dessinés sur la plaque ; dérive ±0,08 rad ; sortie 0,5 s (M.easeOut). Rendu réaliste (HDRI, ombre douce, flou de mouvement).',
  params: { max: 1200, unite: 'k', paliers: 'Stable,Ça monte,Ça marche,Viral', teintes: '--muted,--warning,--success,--accent-light', lumiere: 200 },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg, col } = threeKit(r);
    const rendu = realiste({ tourne: (+p.lumiere || 0) * Math.PI / 180 });   // lumiere = angle du studio en degrés
    const W0 = r.clientWidth || 480, H0 = r.clientHeight || 270, por = W0 < H0, D = span(r, tl, 5);
    const PW = por ? 3.8 : 6, PH = por ? 4.6 : 3.2, sx = PW / 6, sy = PH / 3.2;
    const g = new THREE.Group(); scene.add(g);
    // Verre teinté par --surface-2 (palette du style), peu réfléchissant, avec un liseré d'accent derrière
    const pm = new THREE.MeshPhysicalMaterial({ color: col('--surface-2'), roughness: .22, metalness: 0, clearcoat: .4, clearcoatRoughness: .2, envMapIntensity: .12, emissive: col('--surface-2'), emissiveIntensity: .35 });
    const rim = slab(PW + .08, PH + .08, .06, .22, mats.glow('--accent')); rim.position.z = -.3; g.add(rim);   // grande plaque : verre plus dépoli et plus teinté
    const plate = slab(PW, PH, .08, .2, pm); plate.position.z = -.25; g.add(plate);
    const curve = new THREE.CatmullRomCurve3([[-2.6, -1.15], [-1.5, -1.05], [-.6, -.55], [.3, -.4], [1.3, .3], [2.6, 1.05]].map(([x, y]) => new THREE.Vector3(x * sx, y * sy - (por ? .4 : 0), 0)));
    const SEG = 240, RAD = 14, geo = new THREE.TubeGeometry(curve, SEG, .065, RAD, false);
    const NAMES = String(p.paliers).split(',').map(s => s.trim());
    const TEINTES = String(p.teintes).split(',').map(s => s.trim());   // une variable du style par palier (ex. tout en --accent : fil rouge)
    const STAGES = [0, 1, 2, 3].map(i => [NAMES[i] || '', col(TEINTES[i] || TEINTES[TEINTES.length - 1])]);
    const tm = new THREE.MeshPhysicalMaterial({ metalness: .3, roughness: .2, clearcoat: 1, emissiveIntensity: .45 });
    g.add(new THREE.Mesh(geo, tm));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.13, 32, 16), mats.glow('--text')); g.add(tip);
    const HW = Math.min(3.8, PW - .3);
    const head = face(HW, 1.05, (c, s = 0, v = '0') => {
      c.textBaseline = 'middle';
      c.font = font('--font-body', 600, .3); c.fillStyle = '#' + STAGES[s][1].getHexString(); c.fillText(STAGES[s][0], .05, .24);
      c.font = font('--font-title', 800, .62); c.fillStyle = T('--text'); c.fillText(v, .05, .78);
    });
    head.position.set(-PW / 2 + .12 + HW / 2, PH / 2 - .68, -.2); g.add(head);
    const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.unite;
    const dIn = Math.min(M.dur * 1.3, D / 4), dOut = Math.min(.5, D / 6), tc = Math.min(3, D * .6), t0 = dIn * .6, MAX = +p.max || 0;
    const camZ = por ? (PW + .9) / (2 * Math.tan(20 * Math.PI / 180) * (W0 / H0)) : 6.3, eIn = gsap.parseEase(M.easeIn);
    let last = '';
    const o = { t: 0 };
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut), u = Math.min(1, Math.max(0, (t - t0) / tc)), k = Math.max(.002, .65 * u + .35 * eIn(u));
      // Le texte suit l'image (o.t), pas les sous-images du flou de mouvement : pas de chiffres superposés
      const uT = Math.min(1, Math.max(0, (o.t - t0) / tc)), kT = Math.max(.002, .65 * uT + .35 * eIn(uT)), s = Math.min(3, Math.floor(kT * 4)), v = nf(MAX * kT ** 1.8), key = s + '|' + v;
      if (key !== last) { last = key; head.userData.update(s, v); }
      geo.setDrawRange(0, Math.floor(SEG * k) * RAD * 6);
      const sc = Math.min(3, Math.floor(k * 4)); tm.color.copy(STAGES[sc][1]); tm.emissive.copy(STAGES[sc][1]);
      tip.position.copy(curve.getPointAt(k)); tip.scale.setScalar(1 + Math.sin(t * 9) * .12);
      g.rotation.y = -.35 + a * .25 + Math.sin(t * .5) * .08; g.rotation.x = -.12 + (1 - a) * .5;
      g.scale.setScalar(Math.max(.001, (.85 + .15 * a) * (1 - z * .6)));
      g.position.y = (1 - a) * -1 + z * .6;
      cam.position.set(0, .2, camZ); cam.lookAt(0, 0, 0);
    };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
