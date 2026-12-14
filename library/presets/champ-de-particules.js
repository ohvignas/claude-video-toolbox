// Champ de particules : nuée de points lumineux sur une sphère de Fibonacci (épaisseur ±8 %), en Three.js.
// Entrée : les points se rassemblent depuis 1,9 fois le rayon et s'allument (2 × M.dur, M.easeIn).
// Vie : rotation 0,22 rad/s autour d'un axe incliné de 0,35 rad, houle de chaque point (±0,06, phase propre),
// travelling avant de 0,25 unité/s (au plus 1,5) qui s'arrête sphère entière dans le petit côté du cadre. Points ronds et doux, plus petits et plus pâles au loin.
// Sortie : la sphère se dilate (× 1,35) et s'éteint (M.easeOut). Fond sombre : mélange additif ; fond clair : normal.
MotionLib.register('champ-de-particules', ({ threeKit, span, vie, fondClair }) => ({
  cat: 'Fonds animés', name: 'Champ de particules', duree: 6,
  use: 'Fond 3D vivant sous un titre, une intro, un sujet tech ou IA',
  desc: '1 500 points (accent clair → accent secondaire) sur une sphère de rayon 2,2 qui se rassemblent (2 × M.dur), tournent à 0,22 rad/s et ondulent (±0,06) ; travelling avant 0,25 u/s (≤ 1,5) qui finit sphère entière dans le cadre (16:9 et 9:16), sortie en dilatation × 1,35 (M.easeOut).',
  params: { points: 1500, couleur: 'accent-light', couleur2: 'accent-2', taille: .07 },
  three: true, html: '<div class="fd fd-pts"></div><canvas></canvas>',
  build(r, tl, _T, p, M) {
    const { THREE, scene, cam, ren, draw, col, rng } = threeKit(r);
    const n = Math.max(1, Math.min(20000, Math.round(+p.points))), rand = rng(7);
    const pos = new Float32Array(n * 3), cols = new Float32Array(n * 3), ph = new Float32Array(n);
    const c1 = col('--' + p.couleur), c2 = col('--' + p.couleur2), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const u = Math.acos(1 - 2 * (i + .5) / n), v = i * 2.39996, k = 2.2 * (1 + (rand() - .5) * .16);
      pos.set([Math.sin(u) * Math.cos(v) * k, Math.cos(u) * k, Math.sin(u) * Math.sin(v) * k], i * 3);
      c.copy(c1).lerp(c2, (1 - Math.cos(u)) / 2 * .8 + rand() * .2); cols.set([c.r, c.g, c.b], i * 3);
      ph[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('acol', new THREE.BufferAttribute(cols, 3));
    g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
    const clair = fondClair(), buf = ren.getDrawingBufferSize(new THREE.Vector2());
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScatter: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: +p.taille || .05 },
        uPix: { value: buf.y / (2 * Math.tan(cam.fov * Math.PI / 360)) }, uCam: { value: 6 } },
      vertexShader: `attribute vec3 acol; attribute float phase; uniform float uTime, uScatter, uSize, uPix, uCam;
        varying vec3 vCol; varying float vNear;
        void main(){
          vec3 n = normalize(position);
          vec3 p = position * (1. + uScatter * (.5 + phase)) + n * .06 * sin(uTime * 1.3 + phase * 6.2832);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * uPix / -mv.z;
          vCol = acol; vNear = 1. - smoothstep(-2.5, 2.5, -mv.z - uCam);
        }`,
      fragmentShader: `uniform float uOpacity; varying vec3 vCol; varying float vNear;
        void main(){
          float d = length(gl_PointCoord - .5), a = 1. - smoothstep(.05, .5, d);
          gl_FragColor = vec4(vCol * (.55 + .45 * vNear), a * a * uOpacity * (.3 + .7 * vNear));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: clair ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const cloud = new THREE.Points(g, mat); cloud.rotation.x = .35; scene.add(cloud);
    // Cadrage : en fin de travelling, la sphère (rayon 2,2 + épaisseur + houle ≈ 2,6) tient dans le petit côté du cadre (champ 40°),
    // en 16:9 comme en 9:16 ; la caméra part de plus loin d'autant que le travelling
    const D = span(r, tl, 6), dolly = Math.min(1.5, .25 * D), zEnd = 2.6 / (Math.tan(20 * Math.PI / 180) * Math.min(1, cam.aspect)), z0 = zEnd + dolly, d2 = Math.min(2 * M.dur, D / 3), eIn = gsap.parseEase(M.easeIn);
    vie(tl, D, (t, e) => {
      const gather = t < D / 2 ? 1 - eIn(Math.min(1, t / d2)) : 0;   // rassemblement à l'entrée (2 × M.dur)
      mat.uniforms.uTime.value = t;
      mat.uniforms.uScatter.value = t < D / 2 ? .9 * gather : .35 * (1 - e);
      mat.uniforms.uOpacity.value = t < D / 2 ? 1 - gather : e;
      cloud.rotation.y = .22 * t; mat.uniforms.uCam.value = z0 - dolly * t / D;
      cam.position.set(0, 0, z0 - dolly * t / D); cam.lookAt(0, 0, 0); draw();
    }, { M, fin: 0 });
  },
}));
