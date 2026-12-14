// Objet 3D tournant : un modèle GLB (ou, sans modèle, une forme générée) pivote sur une platine dans un studio réaliste
// (Three.js : HDRI, ombre douce, flou de mouvement). Le modèle se donne par data-modele="style/modeles/objet.glb" (chemin relatif à la
// composition ; style.py add <style> objet.glb range un .glb dans style/modeles/) ; MotionLib.precharger() le charge avant le rendu
// (il lit les data-modele de la page), car HyperFrames rend image par image : rien ne se charge en cours de route.
// Le modèle est centré, mis à l'échelle (plus grande dimension = 2,3) et posé sur le sol du studio ; ses animations GLB sont jouées par
// le temps du clip (AnimationMixer.setTime, reproductible). Repli sans modèle (ou introuvable) : nœud torique laqué d'accent et anneau chrome.
// Entrée : le modèle grossit de ×0,6 → 1 en tournant d'un demi-tour de plus (M.easeIn, 1,2 s au plus). Vie : rotation continue d'un tour
// (`tours`) par clip, léger flottement ±0,04, caméra ±0,2 qui dérive. Sortie : le modèle rétrécit en montant de 0,5 (M.easeOut).
MotionLib.register('objet-3d-tournant', ({ span, threeKit }) => ({
  cat: 'Objets 3D', name: 'Objet 3D tournant', duree: 5,
  use: 'Présenter un produit, une mascotte ou un objet 3D (GLB) sur platine',
  desc: 'Modèle GLB de `modele` (data-modele, ex. style/modeles/objet.glb) centré et mis à l\'échelle (2,3 de plus grande dimension), posé sur un sol de studio ; platine : `tours` tour(s) par clip, entrée ×0,6 → 1 avec demi-tour supplémentaire (≤ 1,2 s, M.easeIn), flottement ±0,04, caméra ±0,2 ; animations du GLB jouées par le temps du clip ; sortie : rétrécissement et montée de 0,5 (M.easeOut). Sans modèle : nœud torique d\'accent et anneau chrome. Rendu réaliste (HDRI, ombre, flou de mouvement).',
  params: { modele: '', tours: 1, lumiere: 160 },
  three: true, html: '<canvas></canvas>',
  build(r, tl, _T, p, M) {
    const { THREE, scene, cam, realiste, mats, seg } = threeKit(r);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, D = span(r, tl, 5), gltf = p.modele && window.MotionLib.modeles && window.MotionLib.modeles[p.modele];
    const pivot = new THREE.Group(), turn = new THREE.Group(); pivot.add(turn); scene.add(pivot);
    let mixer = null, haut = 2.3;
    if (gltf) {
      const obj = gltf.scene.clone(true), box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const k = 2.3 / (Math.max(size.x, size.y, size.z) || 1);
      obj.position.sub(ctr); const wrap = new THREE.Group(); wrap.add(obj); wrap.scale.setScalar(k); turn.add(wrap); haut = size.y * k;
      if (gltf.animations && gltf.animations.length) { mixer = new THREE.AnimationMixer(obj); gltf.animations.forEach(a => mixer.clipAction(a).play()); }
    } else {
      // Repli : nœud torique laqué + anneau chrome qui l'entoure
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(.7, .24, 220, 36, 2, 3), mats.accent()), ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .035, 16, 120), mats.chrome());
      ring.rotation.x = Math.PI / 2.4; turn.add(knot, ring); haut = 2.2;
    }
    const rendu = realiste({ sol: -haut / 2 - .12, tourne: (+p.lumiere || 0) * Math.PI / 180 });
    const camZ = Math.max(6.2, 3.6 / (2 * Math.tan(20 * Math.PI / 180) * (W / H))), dIn = Math.min(1.2, D * .3), dOut = Math.min(.55, D / 6);
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut);
      if (mixer) mixer.setTime(t);
      turn.rotation.y = (t / D) * Math.PI * 2 * (+p.tours || 1) + (1 - a) * Math.PI;
      pivot.scale.setScalar(Math.max(.001, (.6 + .4 * a) * (1 - z))); pivot.position.y = Math.sin(t * 1.5) * .04 + z * .5;
      cam.position.set(Math.sin(t * .4) * .2, .55 + Math.sin(t * .6) * .05, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));
