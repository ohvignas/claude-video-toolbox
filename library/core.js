/* Moteur de la bibliothèque de presets d'animation (video-toolbox).
 * Requiert GSAP 3 (SplitText, DrawSVGPlugin, CustomEase enregistrés s'ils sont chargés) et THREE pour les presets 3D.
 *
 * Un preset est un fichier library/presets/<id>.js qui appelle :
 *   MotionLib.register('<id>', kit => ({ cat, name, desc, use, duree, params, html, build(root, tl, T, p, M), three?, signature? }))
 *   params = réglages modifiables et leurs valeurs par défaut ({ texte: 'Bonjour', formes: true }) ;
 *   html peut être une fonction html(p, esc) ; build reçoit p (valeurs finales) et M (mouvement du style, voir motion()).
 *   Dans build, utiliser le M reçu en argument, pas kit.M : c'est le mouvement lu au moment du montage.
 *   Réglages interdits (lus par HyperFrames sur le .clip) : start, duration, preset, width, height, composition-id, track-index, track-kind.
 *   signature = { ease, raison } : le seul ease en dur admis dans le preset, avec sa justification.
 *   Toujours entrée → vie → sortie (jamais un plan figé), timeline finie, couleurs en var(--…) / T('--…').
 *   Outils du kit : span(r, tl, d) = durée du clip hôte ; vie(tl, D, fn, { M, fin }) = calque piloté par le temps
 *   avec enveloppe entrée / sortie (fonds, lumières) ; fondClair() ; threeKit(r) / kit3d (3D) ; fr, icon, esc.
 *   logo : le logo du style (voir plus bas) ; logo.get() = { canvas, ratio, fill, rayon, svg } une fois MotionLib.precharger() attendu,
 *   logo.into(<canvas>) le dessine (même sans precharger, en différé).
 *
 * Utilisation (galerie ou composition HyperFrames) :
 *   <link rel="stylesheet" href="style/style.css"> <script src="style/style.js"></script>   // tokens + window.STYLE
 *   MotionLib.applyStyle();                         // repli : window.STYLE_TOKENS si style.css absent
 *   MotionLib.mountAll(document, tl);               // chaque [data-preset] au début de son .clip
 *   MotionLib.mount('fond-uni', el, tl);            // ou un preset à la main
 *   Réglages au montage : data-texte="…" sur l'élément ou un parent, ou mount(id, el, tl, { texte: '…' }).
 */
(function () {
  gsap.registerPlugin(...[window.SplitText, window.DrawSVGPlugin, window.CustomEase].filter(Boolean));

  const T = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  // Mouvement du style (style.json → mouvement), lu à chaque appel : M = { easeIn, easeOut, dur, stagger, amort }
  //   easeIn = ease d'entrée (ease_entree), easeOut = ease de sortie (ease_sortie), dur = durée d'entrée en s,
  //   stagger = décalage entre éléments en s, amort = amortissement des ressorts (1.0 / 0.8 / 0.5).
  const num = (v, d) => (v === '' || v == null || !Number.isFinite(+v) ? d : +v);
  function motion() {
    const m = (window.STYLE && window.STYLE.mouvement) || {};
    return {
      easeIn: m.ease_entree || 'expo.out',
      easeOut: m.ease_sortie || 'power2.in',
      dur: num(m.duree_entree_s, .6),
      stagger: num(m.stagger_s, .07),
      amort: num(m.amortissement, .8),
    };
  }
  const ICON_BOLT = '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#fff"/></svg>';
  const CURSOR = '<svg class="cur" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>';

  // Three.js piloté par la timeline (jamais requestAnimationFrame) : HyperFrames peut seeker image par image
  function threeKit(r) {
    const THREE = window.THREE;   // r187 = module ES : la page l'importe et l'expose (voir gallery.html / composition.template.html)
    if (!THREE) throw new Error('Three.js absent : importer three en module et faire window.THREE = THREE');
    const cv = r.querySelector('canvas'), w = r.clientWidth || 400, h = r.clientHeight || 225;
    // Taille CSS explicite : sinon, avec pixelRatio 4, le canvas garde sa taille interne (1920 px) et déborde de la scène 480×270
    Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
    const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    // Les scènes sont dessinées sur une scène de référence 480×270 ; une composition agrandie fixe MotionLib.pixelRatio
    ren.setPixelRatio(window.MotionLib.pixelRatio || Math.min(2, devicePixelRatio)); ren.setSize(w, h, false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, w / h, .1, 100);
    cam.position.set(0, 0, 6);
    // Lumières physiques depuis r155 : ×π et decay 0 redonnent le rendu d'origine (guide de migration Three.js)
    scene.add(new THREE.AmbientLight(0xffffff, .5 * Math.PI));
    const key = new THREE.PointLight(T('--accent-light'), 40 * Math.PI, 0, 0); key.position.set(3, 3, 4); scene.add(key);
    const rim = new THREE.PointLight(T('--accent-2'), 30 * Math.PI, 0, 0); rim.position.set(-4, -2, 2); scene.add(rim);
    // forceContextLoss rend le contexte WebGL au navigateur (≈ 16 au plus par page : galerie)
    r._dispose = () => { ren.dispose(); ren.forceContextLoss(); };
    return { scene, cam, ren, draw: () => ren.render(scene, cam), ...kit3d(THREE, scene, ren, cam) };
  }

  // Outils 3D partagés : studio de reflets, matériaux, rendu réaliste, textures canvas, hasard seedé
  function kit3d(THREE, scene, ren, cam) {
    const col = n => new THREE.Color(T(n));
    // Studio de reflets : panneaux lumineux aux couleurs du style, pré-filtrés en environnement (PMREM)
    function studio(k = 1, lights = .2) {
      const s = new THREE.Scene(); s.background = col('--bg');
      [['#fff', 3, 8, 2, 0, 5, 2], [T('--accent-light'), 4, 3, 6, -6, 0, 1], [T('--accent-2'), 3, 3, 6, 6, 1, -1], ['#fff', 1.5, 10, 1, 0, -4, 4]]
        .forEach(([c, i, w, h, x, y, z]) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i * k), side: THREE.DoubleSide }));
          m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
        });
      const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromScene(s, .03).texture; pm.dispose();
      // L'environnement éclaire déjà : les points lumineux de threeKit ne gardent qu'un liseré coloré (sinon cartes saturées)
      scene.traverse(o => { if (o.isPointLight) o.intensity *= lights; });
    }
    // Matériaux prêts : surface de carte (faux verre laqué), accent laqué, chrome, émissif
    const mats = {
      // Verre fumé épais teinté par --surface : opaque (le fond reste celui du montage), les softbox du studio s'y reflètent
      card: () => new THREE.MeshPhysicalMaterial({ color: col('--surface'), roughness: .16, metalness: 0, ior: 1.5, specularIntensity: 1,
        clearcoat: 1, clearcoatRoughness: .04, sheen: .4, sheenRoughness: .5, sheenColor: col('--accent-light') }),
      solid: () => new THREE.MeshPhysicalMaterial({ color: col('--surface'), metalness: .75, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }),
      accent: () => new THREE.MeshPhysicalMaterial({ color: col('--accent'), metalness: .35, roughness: .22, clearcoat: 1, clearcoatRoughness: .05 }),
      chrome: (n = '--accent-light') => new THREE.MeshPhysicalMaterial({ color: col(n), metalness: 1, roughness: .14, clearcoat: 1, clearcoatRoughness: .06 }),
      glow: (n = '--accent-light') => new THREE.MeshBasicMaterial({ color: col(n), toneMapped: false }),
    };
    // Formes laquées derrière le verre (sphère, tore, pavé) : c'est leur flou à travers les cartes qui fait le glassmorphisme.
    // const halo = blobs(); puis halo(t) dans onUpdate. spread / size / z : écart, taille et profondeur.
    function blobs({ spread = 1.3, size = .7, z = -1.6 } = {}) {
      const g = new THREE.Group(); g.position.z = z; scene.add(g);
      const items = [
        [new THREE.SphereGeometry(.62, 48, 24), mats.accent(), -1.7, .75],
        [new THREE.TorusGeometry(.48, .2, 24, 64), mats.chrome('--accent-2'), 1.75, -.55],
        [new THREE.RoundedBoxGeometry(.8, .8, .8, 4, .18), mats.chrome('--accent-light'), .5, .95],
      ].map(([geo, m, x, y], i) => { const o = new THREE.Mesh(geo, m); o.scale.setScalar(size); g.add(o); return { o, x: x * spread, y: y * spread, i }; });
      return t => items.forEach(({ o, x, y, i }) => {
        o.position.set(x + Math.sin(t * .5 + i * 2) * .18, y + Math.sin(t * .7 + i) * .14, Math.sin(t * .4 + i) * .2);
        o.rotation.set(t * .4 + i, t * .6 + i, 0);
      });
    }
    // Pavé arrondi (carte, bouton, pill)
    const slab = (w, h, d, rad, mat) => new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 4, Math.min(rad, d / 2 - .001, h / 2 - .001)), mat);
    // Texture dessinée au canvas (texte, UI) : px par unité monde, redessinable (compteurs, frappe)
    function face(w, h, paint, ppu = 260) {
      const c = document.createElement('canvas'); c.width = Math.round(w * ppu); c.height = Math.round(h * ppu);
      const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = ren.capabilities.getMaxAnisotropy();
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
      let last = [];
      const update = (...a) => { last = a; ctx.clearRect(0, 0, c.width, c.height); ctx.save(); ctx.scale(ppu, ppu); paint(ctx, ...a); ctx.restore(); tex.needsUpdate = true; };
      update(); document.fonts && document.fonts.ready.then(() => update(...last));   // police du style chargée après coup
      mesh.userData.update = update; return mesh;
    }
    // Police CSS du style pour le canvas : font('--font-title', 900, .3) → taille en unités monde
    const font = (n, weight, size) => `${weight} ${size}px ${T(n)}`;
    // Hasard reproductible (jamais Math.random)
    const rng = (seed = 1) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const clamp01 = v => Math.max(0, Math.min(1, v));
    // Progression easée d'une fenêtre [a, a+d] du temps t
    const seg = (t, a, d, ease = motion().easeIn) => gsap.parseEase(ease)(clamp01((t - a) / d));
    // Rendu réaliste : studio de softbox neutres, lumière clé avec ombre douce sur un sol invisible,
    // flou de mouvement (sous-images moyennées), tone mapping Neutral, grain fin. Remplace studio() + draw().
    //   const R = realiste({ sol: -1.3 }); puis R.render(pose, t) dans onUpdate, pose(t) = placer les objets à l'instant t.
    //   Objets qui projettent une ombre : o.castShadow = true. samples = sous-images (1 = sans flou), shutter en s.
    //   Avec MotionLib.hdri (photo de studio chargée par la page), les reflets viennent d'un vrai studio ; sinon softbox simulées.
    function realiste({ sol = -1.3, ombre = .45, samples = 6, shutter = 1 / 60, grain = .035, expo = 1, tourne = 0 } = {}) {
      const hdri = window.MotionLib.hdri;
      if (hdri) {
        hdri.mapping = THREE.EquirectangularReflectionMapping;
        const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromEquirectangular(hdri).texture; pm.dispose();
        scene.environmentRotation.set(0, tourne, 0);
        // Contre-jour discret à la couleur du style : la marque sur les tranches, sans rien ajouter à l'image
        const rimL = new THREE.DirectionalLight(col('--accent-light'), 1.2); rimL.position.set(3, 2, -4); scene.add(rimL);
      }
      const s = new THREE.Scene(); s.background = new THREE.Color(.012, .012, .014);
      // Softbox : grand plafond, deux bandes latérales, contre-jour discret teinté par l'accent, rebond du sol
      [[new THREE.Color(1, 1, 1), 5, 7, 4, 0, 6, 2], [new THREE.Color(1, .98, .95), 3, 1.2, 6, -6, 1, 2], [new THREE.Color(.95, .97, 1), 2.2, 1.2, 6, 6, 1, 1],
        [col('--accent-light').lerp(new THREE.Color(1, 1, 1), .5), 1.6, 6, 1.5, 0, 2, -6], [new THREE.Color(1, 1, 1), .25, 12, 12, 0, -5, 0]]
        .forEach(([c, i, w, h, x, y, z]) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(i), side: THREE.DoubleSide }));
          m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
        });
      if (!hdri) { const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromScene(s, .02).texture; pm.dispose(); }
      scene.environmentIntensity = 1;
      scene.traverse(o => { if (o.isPointLight || o.isAmbientLight) o.intensity = 0; });
      // Lumière clé (soleil de studio) : ombre douce VSM projetée sur un sol qui ne montre que l'ombre
      ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.VSMShadowMap;
      const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-1.5, 8, .2); key.castShadow = true;
      // Zone d'ombre plus grande que le sol (24 > 20) : sinon le bord de la carte d'ombre VSM trace un trait gris sur le sol
      Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: .5, far: 20 });
      key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 14; key.shadow.blurSamples = 16; key.shadow.bias = -.0004;
      scene.add(key);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: ombre }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = sol; floor.receiveShadow = true; scene.add(floor);
      // Cibles : une sous-image (MSAA) et l'accumulateur, en flottant linéaire
      const size = ren.getDrawingBufferSize(new THREE.Vector2());
      const rtS = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
      const rtA = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
      const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); qs.add(quad);
      const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
      const add = new THREE.ShaderMaterial({ uniforms: { t: { value: rtS.texture }, w: { value: 1 } }, vertexShader: vert,
        fragmentShader: 'uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv) * w; }',
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
        depthTest: false, depthWrite: false, toneMapped: false });
      // Sortie : couleurs prémultipliées → tone mapping + sRGB, légère aberration chromatique sur les bords, grain seedé par l'image
      const out = new THREE.ShaderMaterial({ uniforms: { t: { value: rtA.texture }, seed: { value: 0 }, grain: { value: grain } }, vertexShader: vert,
        fragmentShader: `uniform sampler2D t; uniform float seed, grain; varying vec2 vUv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
          void main(){
            vec2 d = (vUv - .5) * .0025;
            vec4 c = texture2D(t, vUv); float r = texture2D(t, vUv + d).r, b = texture2D(t, vUv - d).b;
            vec3 rgb = vec3(r, c.g, b) / max(c.a, 1e-4);
            rgb *= 1. + (h(gl_FragCoord.xy) - .5) * grain * 2.;
            gl_FragColor = vec4(max(rgb, 0.), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a);
          }`, depthTest: false, depthWrite: false, toneMapped: true });
      ren.toneMapping = THREE.NeutralToneMapping; ren.toneMappingExposure = expo;
      return {
        key, floor,
        render(pose, t) {
          const n = Math.max(1, samples | 0);
          if (!this.ombres) {   // les objets pleins projettent une ombre ; pas les textures de texte ni les objets lumineux
            scene.traverse(m => { if (m.isMesh && m !== floor) m.castShadow = !(m.material.isMeshBasicMaterial || m.material.transparent); });
            this.ombres = true;
          }
          ren.autoClear = false;   // sinon chaque passe efface l'accumulateur
          ren.setRenderTarget(rtA); ren.setClearColor(0, 0); ren.clear();
          for (let i = 0; i < n; i++) {
            pose(t - shutter * (n > 1 ? 1 - i / (n - 1) : 0));   // obturateur ouvert juste avant t, fermé à t (état final = t)
            ren.setRenderTarget(rtS); ren.setClearColor(0, 0); ren.clear(); ren.render(scene, cam);
            add.uniforms.w.value = 1 / n; quad.material = add; ren.setRenderTarget(rtA); ren.render(qs, qCam);
          }
          out.uniforms.seed.value = Math.round(t * 30) % 997; quad.material = out;
          ren.setRenderTarget(null); ren.setClearColor(0, 0); ren.clear(); ren.render(qs, qCam);
          ren.autoClear = true;
        },
      };
    }
    return { THREE, col, studio, realiste, blobs, mats, slab, face, font, rng, seg, clamp01 };
  }

  // Texte injecté dans du HTML (réglages venant du montage)
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  // Réglages : défauts du preset < data-<clé> sur l'élément ou un parent < valeurs passées à mount
  function params(a, root, over) {
    const p = { ...(a.params || {}) };
    for (const k of Object.keys(p)) {
      const host = root.closest(`[data-${k}]`); if (!host) continue;
      const v = host.getAttribute(`data-${k}`), d = p[k];
      p[k] = typeof d === 'number' ? +v : typeof d === 'boolean' ? !/^(false|0|non|no)$/i.test(v) : v;
    }
    return Object.assign(p, over);
  }

  // Durée d'un calque de fond : celle du clip HyperFrames hôte (data-duration), sinon de la timeline, sinon d
  const span = (r, tl, d = 8) => +(r.closest('[data-duration]') || {}).dataset?.duration || tl.duration() || d;

  // Vie d'un calque piloté par le temps (fonds, lumières) : fn(t, env) appelée à chaque image, t de 0 à D (s).
  //   env = enveloppe 0 → 1 pendant l'entrée (d = min(M.dur, D/3), M.easeIn), 1 pendant la vie,
  //   1 → fin pendant la sortie (d, M.easeOut). Les dérives se calculent dans fn (Math.sin du temps) : jamais d'arrêt de yoyo.
  //   vie(tl, D, (t, e) => { … }, { M, fin: .35 }) ; fn(0, 0) est appelé tout de suite (première image juste).
  function vie(tl, D, fn, { M = motion(), fin = 0, at = 0 } = {}) {
    const d = Math.min(M.dur, D / 3), eIn = gsap.parseEase(M.easeIn), eOut = gsap.parseEase(M.easeOut), o = { t: 0 };
    const env = t => t < d ? eIn(t / d) : t > D - d ? 1 - (1 - fin) * eOut(Math.min(1, (t - D + d) / d)) : 1;
    fn(0, 0);
    return tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate: () => fn(o.t, env(o.t)) }, at);
  }
  // Fond du style clair ? (luminance de --bg > 0,5) : une lumière additive (screen) ne se voit pas sur fond clair.
  function fondClair() {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = '#000'; c.fillStyle = T('--bg') || '#000';
    const v = c.fillStyle.startsWith('#') ? c.fillStyle.slice(1).match(/../g).map(h => parseInt(h, 16)) : c.fillStyle.match(/[\d.]+/g).map(Number);
    return (.2126 * v[0] + .7152 * v[1] + .0722 * v[2]) / 255 > .5;
  }

  // Logo du style : window.STYLE.logo (fichier, fichier_fond_sombre) dans style/ ; repli assets/logo.png du plugin, puis un monogramme.
  // Chargé une fois par MotionLib.precharger() (décodé : le rendu image par image ne l'attend jamais), mis dans MotionLib.logo :
  //   { canvas, ratio (L/H), fill (part du rectangle englobant qui est opaque), rayon (coin arrondi, 0 → 0,5 de min(L, H)), svg (texte si le logo est un .svg) }.
  // Un PNG à fond blanc opaque (icône d'appli sans transparence) est détouré : fond relié aux bords rendu transparent, liseré adouci.
  function detourer(cv) {
    const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
    let im; try { im = ctx.getImageData(0, 0, w, h); } catch (e) { return cv; }   // canvas « teinté » (file://) : logo laissé tel quel
    const d = im.data, blanc = p => d[p * 4 + 3] > 200 && Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) >= 232;
    if (![0, w - 1, (h - 1) * w, h * w - 1].every(blanc)) return cv;
    const vu = new Uint8Array(w * h), pile = [], push = p => { if (!vu[p] && blanc(p)) { vu[p] = 1; pile.push(p); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (pile.length) { const p = pile.pop(), x = p % w; if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < w * h - w) push(p + w); }
    const near = (p, m) => { const x = p % w; return (x > 0 && m[p - 1]) || (x < w - 1 && m[p + 1]) || (p >= w && m[p - w]) || (p < w * h - w && m[p + w]); };
    const r1 = new Uint8Array(w * h), r2 = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) if (!vu[p] && near(p, vu)) r1[p] = 1;
    for (let p = 0; p < w * h; p++) if (!vu[p] && !r1[p] && near(p, r1)) r2[p] = 1;
    for (let p = 0; p < w * h; p++) {
      const i = p * 4;
      if (vu[p]) { d[i + 3] = 0; continue; }
      if (!r1[p] && !r2[p]) continue;
      // Pixel de bord = mélange du logo et du blanc : alpha d'après la blancheur, couleur « dé-mélangée »
      const a = Math.max(.04, Math.min(1, (255 - Math.min(d[i], d[i + 1], d[i + 2])) / 215));
      for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, (d[i + c] - 255 * (1 - a)) / a));
      d[i + 3] = Math.round(255 * a);
    }
    ctx.putImageData(im, 0, 0); return cv;
  }
  // Rogne au rectangle englobant des pixels visibles ; mesure remplissage et rayon des coins
  function rogner(cv) {
    const w = cv.width, h = cv.height; let d;
    try { d = cv.getContext('2d').getImageData(0, 0, w, h).data; } catch (e) { return { canvas: cv, ratio: w / h, fill: 1, rayon: 0 }; }
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { canvas: cv, ratio: w / h, fill: 1, rayon: 0 };
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, out = document.createElement('canvas'); out.width = bw; out.height = bh;
    out.getContext('2d').drawImage(cv, x0, y0, bw, bh, 0, 0, bw, bh);
    let opaque = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[(y * w + x) * 4 + 3] > 128) opaque++;
    // Coin arrondi : le premier pixel opaque sur la diagonale du coin est à r·(1 − 1/√2) de chaque bord
    let k = 0; while (k < Math.min(bw, bh) / 2 && d[((y0 + k) * w + x0 + k) * 4 + 3] <= 128) k++;
    return { canvas: out, ratio: bw / bh, fill: opaque / (bw * bh), rayon: Math.min(.5, k / .2929 / Math.min(bw, bh)) };
  }
  async function lireLogo(url) {
    const img = new Image(); let svg = null;
    if (/\.svg(\?|#|$)/i.test(url)) { svg = await (await fetch(url)).text(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); } else img.src = url;
    await img.decode();
    const nw = img.naturalWidth || 512, nh = img.naturalHeight || 512, k = svg ? 1024 / Math.max(nw, nh) : Math.min(1, 1024 / Math.max(nw, nh));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(nw * k)); cv.height = Math.max(1, Math.round(nh * k));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return { ...rogner(detourer(cv)), svg, url };
  }
  // Monogramme de secours (aucun logo trouvé) : pastille d'accent portant l'initiale du style
  function logoRepli() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, T('--accent-2') || '#888'); g.addColorStop(1, T('--accent') || '#444');
    c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, 512, 512, 112); c.fill();
    c.fillStyle = '#fff'; c.font = `900 280px ${T('--font-title') || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(((window.STYLE && window.STYLE.nom) || 'M').trim().charAt(0).toUpperCase(), 256, 280);
    return { canvas: cv, ratio: 1, fill: 1, rayon: .22, svg: null, url: null, repli: true };
  }
  async function chargerLogo(base = '') {
    const L = (window.STYLE && window.STYLE.logo) || {}, f = (!fondClair() && L.fichier_fond_sombre) || L.fichier;
    for (const u of [f && 'style/' + f, 'assets/logo.png']) { if (!u) continue; try { return await lireLogo(base + u); } catch (e) { /* fichier absent : suivant */ } }
    return logoRepli();
  }
  const logo = {
    get: () => window.MotionLib.logo || null,
    // Dessine le logo dans un <canvas> ; sans precharger, le charge puis le dessine (le rendu n'attend pas : appeler precharger)
    into(cv) {
      const paint = l => { cv.width = l.canvas.width; cv.height = l.canvas.height; cv.getContext('2d').drawImage(l.canvas, 0, 0); };
      const l = window.MotionLib.logo;
      if (l) { paint(l); return l; }
      chargerLogo().then(x => { window.MotionLib.logo = window.MotionLib.logo || x; paint(window.MotionLib.logo); });
      return null;
    },
  };

  // Kit 2D « fil rouge » : dégradés et lueur partagés (un seul <defs> par page), texte avec mot clé en dégradé.
  //   fr.defs() puis, dans le SVG (viewBox 0 0 480 270) : stroke="url(#ml-grad)", fill="url(#ml-grad-d)", filter="url(#ml-glow)".
  //   fr.rich('Une idée d\'*appli*.', cls) → HTML, le mot entre * en .fr-a (ou cls, ex. 'gv-a'). « / » = retour à la ligne.
  const fr = {
    defs() {
      if (document.getElementById('ml-defs')) return;
      const st = c => `style="stop-color:var(${c})"`;
      document.body.insertAdjacentHTML('beforeend', `<svg id="ml-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
        <linearGradient id="ml-grad" gradientUnits="userSpaceOnUse" spreadMethod="reflect" x1="0" y1="0" x2="480" y2="60"><stop offset="0" ${st('--accent-2')}/><stop offset=".55" ${st('--accent')}/><stop offset="1" ${st('--accent-dark')}/></linearGradient>
        <linearGradient id="ml-grad-d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" ${st('--accent-2')}/><stop offset=".5" ${st('--accent')}/><stop offset="1" ${st('--accent-dark')}/></linearGradient>
        <radialGradient id="ml-halo"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></radialGradient>
        <filter id="ml-glow" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2000" height="700"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs></svg>`);
    },
    rich: (s, cls = 'fr-a') => esc(s).replace(/ ?\/ ?/g, '<br>').replace(/\*([^*]+)\*/g, `<span class="${cls}">$1</span>`),
  };

  // Pictogrammes Lucide 0.460.0 (ISC, lucide.dev) : un tracé par élément SVG, séparés par « | ».
  // icon('palette') → <svg> au trait (currentColor, 24 × 24) ; la taille se règle en CSS.
  const LUCIDE = {
    'bot': 'M12 8V4H8|M6.0 8.0h12.0a2.0 2.0 0 0 1 2.0 2.0v8.0a2.0 2.0 0 0 1 -2.0 2.0h-12.0a2.0 2.0 0 0 1 -2.0 -2.0v-8.0a2.0 2.0 0 0 1 2.0 -2.0z|M2 14h2|M20 14h2|M15 13v2|M9 13v2',
    'bell': 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9|M10.3 21a1.94 1.94 0 0 0 3.4 0',
    'loader-circle': 'M21 12a9 9 0 1 1-6.219-8.56',
    'circle-check': 'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0|m9 12 2 2 4-4',
    'mail': 'M4.0 4.0h16.0a2.0 2.0 0 0 1 2.0 2.0v12.0a2.0 2.0 0 0 1 -2.0 2.0h-16.0a2.0 2.0 0 0 1 -2.0 -2.0v-12.0a2.0 2.0 0 0 1 2.0 -2.0z|m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7',
    'compass': 'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z|M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0',
    'smartphone': 'M7.0 2.0h10.0a2.0 2.0 0 0 1 2.0 2.0v16.0a2.0 2.0 0 0 1 -2.0 2.0h-10.0a2.0 2.0 0 0 1 -2.0 -2.0v-16.0a2.0 2.0 0 0 1 2.0 -2.0z|M12 18h.01',
    'graduation-cap': 'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z|M22 10v6|M6 12.5V16a6 3 0 0 0 12 0v-3.5',
    'store': 'm2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7|M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8|M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4|M2 7h20|M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7',
    'calendar-check': 'M8 2v4|M16 2v4|M5.0 4.0h14.0a2.0 2.0 0 0 1 2.0 2.0v14.0a2.0 2.0 0 0 1 -2.0 2.0h-14.0a2.0 2.0 0 0 1 -2.0 -2.0v-14.0a2.0 2.0 0 0 1 2.0 -2.0z|M3 10h18|m9 16 2 2 4-4',
    'award': 'm15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526|M6.0 8.0a6.0 6.0 0 1 0 12.0 0a6.0 6.0 0 1 0 -12.0 0',
    'palette': 'M13.0 6.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M17.0 10.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M8.0 7.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M6.0 12.5a0.5 0.5 0 1 0 1.0 0a0.5 0.5 0 1 0 -1.0 0|M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z',
    'code': 'M16 18 L22 12 L16 6|M8 6 L2 12 L8 18',
    'clapperboard': 'M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z|m6.2 5.3 3.1 3.9|m12.4 3.4 3.1 4|M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
    'megaphone': 'm3 11 18-5v12L3 14v-3z|M11.6 16.8a3 3 0 1 1-5.8-1.6',
    'message-circle': 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z',
    'sparkles': 'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z|M20 3v4|M22 5h-4|M4 17v2|M5 18H3',
    'calendar': 'M8 2v4|M16 2v4|M5.0 4.0h14.0a2.0 2.0 0 0 1 2.0 2.0v14.0a2.0 2.0 0 0 1 -2.0 2.0h-14.0a2.0 2.0 0 0 1 -2.0 -2.0v-14.0a2.0 2.0 0 0 1 2.0 -2.0z|M3 10h18',
    'briefcase': 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16|M4.0 6.0h16.0a2.0 2.0 0 0 1 2.0 2.0v10.0a2.0 2.0 0 0 1 -2.0 2.0h-16.0a2.0 2.0 0 0 1 -2.0 -2.0v-10.0a2.0 2.0 0 0 1 2.0 -2.0z',
    'hammer': 'm15 12-8.373 8.373a1 1 0 1 1-3-3L12 9|m18 15 4-4|m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5',
    'lightbulb': 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5|M9 18h6|M10 22h4',
    'rocket': 'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z|m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z|M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0|M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5',
    'user': 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2|M8.0 7.0a4.0 4.0 0 1 0 8.0 0a4.0 4.0 0 1 0 -8.0 0',
    'globe': 'M2.0 12.0a10.0 10.0 0 1 0 20.0 0a10.0 10.0 0 1 0 -20.0 0|M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20|M2 12h20',
    'send': 'M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z|m21.854 2.147-10.94 10.939',
    'zap': 'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z',
    'check': 'M20 6 9 17l-5-5',
  };
  const icon = (n, cls = '') => `<svg class="ml-ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(LUCIDE[n] || LUCIDE.sparkles).split('|').map(d => `<path d="${d}"/>`).join('')}</svg>`;

  // kit passé à chaque factory : kit.M est relu à chaque accès (window.STYLE peut arriver après le moteur)
  const kit = { T, ICON_BOLT, CURSOR, threeKit, kit3d, esc, span, vie, fondClair, fr, icon, logo, get M() { return motion(); } };
  const registry = new Map();

  // Repli quand style.css n'est pas chargé : window.STYLE_TOKENS ({ bg: '#…', accent: '#…' } ou { '--bg': … })
  // posés en variables CSS sur target. Si --bg est déjà défini sur target (style.css chargé), ne touche à rien.
  // Renvoie le nombre de variables posées.
  function applyStyle(target = document.documentElement) {
    if (getComputedStyle(target).getPropertyValue('--bg').trim()) return 0;
    const tokens = window.STYLE_TOKENS || {};
    let n = 0;
    for (const [k, v] of Object.entries(tokens)) {
      if (v == null || v === '') continue;
      target.style.setProperty(k.startsWith('--') ? k : '--' + k, String(v)); n++;
    }
    return n;
  }

  function mount(idOrPreset, root, tl, over = {}) {
    const a = typeof idOrPreset === 'string' ? registry.get(idOrPreset) : idOrPreset;
    if (!a) throw new Error('Preset inconnu : ' + idOrPreset);
    const p = params(a, root, over);
    root.innerHTML = typeof a.html === 'function' ? a.html(p, esc) : a.html;
    a.build(root, tl, T, p, motion());
    return tl;
  }

  // Monte chaque [data-preset="<id>"] de root dans sa propre timeline, ajoutée à tl au début de son .clip
  // (data-start du clip HyperFrames, 0 hors clip). Réglages : data-<clé> sur l'élément ou un parent.
  function mountAll(root = document, tl) {
    root.querySelectorAll('[data-preset]').forEach(el => {
      const clip = el.closest('.clip'), at = clip ? +clip.dataset.start || 0 : 0;
      const sub = gsap.timeline();
      mount(el.getAttribute('data-preset'), el, sub);
      tl.add(sub, at);
    });
    return tl;
  }

  window.MotionLib = {
    kit, T, motion, applyStyle, mount, mountAll,
    // Rendu 3D : densité de pixels des canvas Three.js (null = min(2, devicePixelRatio)).
    // Une composition agrandie depuis la scène de référence 480×270 la fixe (ex. 4 pour du 1920×1080).
    pixelRatio: null,
    register(id, factory) { registry.set(id, { id, ...factory(kit) }); },
    get: id => registry.get(id),
    list: () => [...registry.values()],
    // À attendre une fois par la page, après window.THREE (si présent) et avant tout mount : photo de studio HDRI (realiste()),
    // logo du style (MotionLib.logo, lu par les presets « Logo & marque ») et modèles 3D : ceux que déclarent les presets
    // (modeles: ['assets/models/x.glb'], lus par MotionLib.modeles[url]) et ceux de la page (data-modele="style/modeles/x.glb").
    // base = dossier qui contient assets/ et style/ (même dossier que la page par défaut).
    async precharger({ base = '', hdri = 'assets/hdri/studio_small_09_1k.hdr' } = {}) {
      const THREE = window.THREE;
      if (THREE && THREE.HDRLoader && hdri) this.hdri = await new THREE.HDRLoader().loadAsync(base + hdri).catch(() => null);
      this.logo = await chargerLogo(base).catch(() => null) || logoRepli();
      this.modeles = this.modeles || {};
      if (THREE && THREE.GLTFLoader) {
        const gl = new THREE.GLTFLoader();
        const urls = [...new Set([...this.list().flatMap(a => a.modeles || []), ...[...document.querySelectorAll('[data-modele]')].map(e => e.getAttribute('data-modele'))])].filter(u => u && !this.modeles[u]);
        await Promise.all(urls.map(async u => { this.modeles[u] = await gl.loadAsync(base + u).catch(() => null); }));
      }
    },
  };
})();
