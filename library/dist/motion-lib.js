/* motion-lib : fichier généré par scripts/library.mjs, ne pas éditer (sources : library/core.js, library/presets/). */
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
  const kit = { T, ICON_BOLT, CURSOR, threeKit, kit3d, esc, span, vie, fondClair, fr, icon, get M() { return motion(); } };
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
    // À attendre une fois par la page, après window.THREE et avant tout mount : photo de studio HDRI (realiste())
    // et modèles 3D déclarés par les presets (modeles: ['assets/models/x.glb'], lus par MotionLib.modeles[url]).
    // base = dossier qui contient assets/ (même dossier que la page par défaut).
    async precharger({ base = '', hdri = 'assets/hdri/studio_small_09_1k.hdr' } = {}) {
      const THREE = window.THREE;
      if (THREE.HDRLoader && hdri) this.hdri = await new THREE.HDRLoader().loadAsync(base + hdri).catch(() => null);
      this.modeles = this.modeles || {};
      if (THREE.GLTFLoader) {
        const gl = new THREE.GLTFLoader();
        const urls = [...new Set(this.list().flatMap(a => a.modeles || []))].filter(u => !this.modeles[u]);
        await Promise.all(urls.map(async u => { this.modeles[u] = await gl.loadAsync(base + u).catch(() => null); }));
      }
    },
  };
})();

// Fond aurore : trois nappes de lumière floues aux couleurs du style, à poser sous du verre.
// Entrée : les nappes s'ouvrent (échelle .7 → 1, opacité 0 → intensité) en décalé (M.dur, M.easeIn, M.stagger).
// Vie : chaque nappe suit sa propre ellipse lente (périodes 13, 17 et 19 s, amplitude 14 % × 12 % du cadre) :
// les recouvrements changent sans cesse, jamais d'arrêt. Sortie : elles retombent à 35 % (M.easeOut).
// Fond sombre : nappes en mode écran (elles s'additionnent) ; fond clair : mode normal, intensité × 0,6.
MotionLib.register('fond-aurore', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond aurore', duree: 8,
  use: 'Sous des cartes en verre (.glass, cartes 3D) : donne quelque chose à flouter',
  desc: 'Trois nappes floues (accent, accent secondaire, accent clair, mêlés au fond à 100, 70 et 45 % : trois valeurs même si le style n\'a qu\'une couleur ; 78 % du grand côté) qui s\'ouvrent en décalé (M.dur, M.stagger), puis dérivent sur des ellipses de 14 % × 12 % du cadre (périodes 13 à 19 s) ; sortie à 35 % (M.easeOut).',
  params: { intensite: .55, couleurs: 'accent accent-2 accent-light' },
  html: (p, esc) => `<div class="fd fd-aur">${String(p.couleurs).split(/\s+/).filter(Boolean).slice(0, 4)
    .map((c, i) => `<i style="--tc:color-mix(in srgb,var(--${esc(c)}) ${[100, 70, 45, 80][i]}%,var(--bg))"></i>`).join('')}</div>`,
  build(r, tl, _T, p, M) {
    const D = span(r, tl, 8), W = r.clientWidth || 480, H = r.clientHeight || 270, clair = fondClair();
    const I = Math.max(0, Math.min(1, +p.intensite)) * (clair ? .6 : 1);
    // Centre, amplitude et période de chaque nappe (fractions du cadre) : trois trajectoires qui ne se répètent pas ensemble
    const path = [[.2, .25, .14, .12, 13, 0], [.82, .6, .12, .1, 17, 2], [.45, .92, .14, .08, 19, 4], [.6, .1, .1, .1, 23, 1]];
    const blobs = [...r.querySelectorAll('.fd-aur i')], d = Math.min(M.dur, D / 3), eIn = gsap.parseEase(M.easeIn);
    if (!clair) blobs.forEach(b => b.style.mixBlendMode = 'screen');
    vie(tl, D, (t, e) => blobs.forEach((b, i) => {
      const [x, y, ax, ay, per, ph] = path[i], w = 2 * Math.PI / per;
      const k = t < D - d ? eIn(Math.max(0, Math.min(1, (t - i * M.stagger) / d))) : e;   // entrée décalée de M.stagger
      gsap.set(b, { x: W * (x + ax * Math.sin(w * t + ph)), y: H * (y + ay * Math.cos(w * t * .9 + ph)),
        scale: .7 + .3 * k + .05 * Math.sin(w * t * 1.3), opacity: I * k });
    }), { M, fin: .35 });
  },
}));

// Fond dégradé : dégradé linéaire d'une couleur du style vers le fond, avec un point chaud qui glisse le long de l'axe.
// Entrée : la couleur monte de 0 à « intensite » % (M.dur, M.easeIn). Vie : l'angle tourne de 16° sur le clip
// (linéaire, centré sur « angle ») et un point chaud (accent secondaire à 26 %, 90 % du grand côté) glisse de 30 % du cadre
// le long du dégradé en ondulant. Sortie : la couleur retombe à 50 % (M.easeOut).
MotionLib.register('fond-degrade', ({ span, vie }) => ({
  cat: 'Fonds', name: 'Fond dégradé', duree: 8,
  use: 'Fond sobre avec un peu de profondeur',
  desc: 'Dégradé de la couleur « de » (mêlée au fond à 35 %) vers « vers » (160°), à bord franc (couleur tenue jusqu\'à 30 %, fond atteint à 55 %), qui tourne de 16° sur le clip ; point chaud accent secondaire qui glisse de 30 % du cadre ; entrée M.dur, sortie à 50 %.',
  params: { de: 'accent', vers: 'bg', angle: 160, intensite: 35, chaud: 'accent-2' },
  html: (p, esc) => `<div class="fd"><i class="fd-dg"></i><i class="fd-dgs" style="--tc:var(--${esc(p.chaud)})"></i></div>`,
  build(r, tl, _T, p, M) {
    const lin = r.querySelector('.fd-dg'), hot = r.querySelector('.fd-dgs'), D = span(r, tl, 8);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, de = String(p.de).replace(/[^\w-]/g, ''), vers = String(p.vers).replace(/[^\w-]/g, '');
    vie(tl, D, (t, e) => {
      const a = +p.angle - 8 + 16 * t / D, rad = (a - 90) * Math.PI / 180, u = .2 + .3 * t / D;
      // Bord franc : la couleur tient jusqu'à 30 % de l'axe puis rejoint le fond à 55 % (pas un voile diffus)
      const k = +p.intensite * e;
      lin.style.background = `linear-gradient(${a.toFixed(2)}deg,color-mix(in srgb,var(--${de}) ${k.toFixed(2)}%,var(--${vers})),color-mix(in srgb,var(--${de}) ${(.8 * k).toFixed(2)}%,var(--${vers})) 30%,var(--${vers}) 55%)`;
      // Le point chaud suit l'axe du dégradé (du côté coloré vers le fond), avec une ondulation perpendiculaire
      const wob = .05 * Math.sin(2 * Math.PI * t / 9);
      gsap.set(hot, { x: W * (.5 - Math.cos(rad) * (.5 - u) - Math.sin(rad) * wob), y: H * (.5 - Math.sin(rad) * (.5 - u) + Math.cos(rad) * wob), opacity: e });
    }, { M, fin: .5 });
  },
}));

// Fond grain : fond du style avec un grain de pellicule monochrome (bruit gris centré sur 50 %, en lumière douce : moyenne neutre,
// le noir du style reste noir), une lumière douce et une vignette.
// Entrée : le grain et la lumière montent (M.dur, M.easeIn). Vie : nouveau tirage du grain 12 fois par seconde
// (cadence pellicule, graines 1 à 24, déterministe) ; lumière douce qui dérive de 6 % du cadre (période 13 s).
// Sortie : le grain retombe à 50 % (M.easeOut). Grain fin : ~2 px à l'image 1080p (fréquence 2,2 sur la scène 480×270).
MotionLib.register('fond-grain', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond grain', duree: 8,
  use: 'Rendu ciné / papier, casser l\'aplat numérique',
  desc: 'Fond du style avec un grain de film monochrome en lumière douce (bruit fractal centré, ~2 px en 1080p, moyenne neutre : le noir reste noir) retiré 12 fois par seconde, lumière douce qui dérive de 6 % du cadre et vignette ; entrée M.dur, sortie à 50 %.',
  params: { force: .7, cadence: 12 },   // force = opacité du calque de grain en lumière douce (0 à 1)
  html: p => `<div class="fd"><i class="fd-lum"></i><svg class="fd-grain" style="position:absolute;opacity:0;mix-blend-mode:soft-light">
    <filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="1"/>
    <feColorMatrix type="matrix" values=".83 .83 .83 0 -.75 .83 .83 .83 0 -.75 .83 .83 .83 0 -.75 0 0 0 0 1"/></filter>
    <rect width="100%" height="100%"/></svg><i class="vg"></i></div>`,
  build(r, tl, _T, p, M) {
    // Identifiant de filtre propre à ce montage (plusieurs fonds grain sur une page : galerie)
    const id = 'fdg' + (MotionLib._grain = (MotionLib._grain || 0) + 1);
    r.querySelector('filter').id = id; r.querySelector('rect').setAttribute('filter', `url(#${id})`);
    const tb = r.querySelector('feTurbulence'), svg = r.querySelector('svg'), lum = r.querySelector('.fd-lum');
    const D = span(r, tl, 8), W = r.clientWidth || 480, H = r.clientHeight || 270, F = Math.max(0, Math.min(1, +p.force)), c = Math.max(1, +p.cadence || 12);
    if (fondClair()) r.querySelector('.vg').style.boxShadow = 'inset 0 0 140px 30px rgba(0,0,0,.12)';
    let last = -1;
    vie(tl, D, (t, e) => {
      const s = 1 + Math.floor(t * c) % 24;
      if (s !== last) { tb.setAttribute('seed', s); last = s; }
      svg.style.opacity = F * e;
      gsap.set(lum, { x: W * (-.05 + .06 * Math.sin(2 * Math.PI * t / 13)), y: -H * .25, opacity: .3 + .7 * e });
    }, { M, fin: .5 });
  },
}));

// Fond grille : grille fine aux lignes du style, fondue sur les bords, qu'une lumière d'accent parcourt.
// Entrée : la grille se dévoile depuis le centre (masque de 0 à 70 %, M.dur, M.easeIn).
// Vie : la grille glisse d'un pas en diagonale sur le clip (linéaire) ; une lumière (accent clair, rayon 36 %)
// traverse en biais de 15 % à 85 % du cadre en ondulant : elle allume les lignes sur son passage.
// Sortie : la grille retombe à 40 % (M.easeOut).
MotionLib.register('fond-grille', ({ span, vie }) => ({
  cat: 'Fonds', name: 'Fond grille', duree: 8,
  use: 'Sujets tech, interface, tutoriel',
  desc: 'Grille de 32 px (lignes --line de 2 px en 1080p) dévoilée depuis le centre (M.dur), qui glisse d\'un pas en diagonale ; une lumière d\'accent la parcourt en biais (15 → 85 % du cadre) ; sortie à 40 %.',
  params: { pas: 32, lumiere: true },
  html: p => `<div class="fd"><i class="fd-grid"></i>${p.lumiere ? '<i class="fd-grid hi"></i>' : ''}</div>`,
  build(r, tl, _T, p, M) {
    const grids = [...r.querySelectorAll('.fd-grid')], hi = r.querySelector('.fd-grid.hi'), D = span(r, tl, 8), pas = Math.max(4, +p.pas || 32);
    grids.forEach(g => g.style.backgroundSize = `${pas}px ${pas}px`);
    vie(tl, D, (t, e) => {
      const rev = t < D / 2 ? e : 1;   // dévoilement à l'entrée seulement ; à la sortie la grille s'estompe sans se refermer
      grids.forEach(g => { gsap.set(g, { x: pas * t / D, y: pas * t / D }); g.style.setProperty('--gr', (70 * rev).toFixed(2) + '%'); });
      grids[0].style.opacity = .4 + .6 * e;
      if (hi) {
        const u = t / D;
        hi.style.setProperty('--mx', (15 + 70 * u).toFixed(2) + '%');
        hi.style.setProperty('--my', (30 + 40 * u + 8 * Math.sin(2 * Math.PI * t / 5)).toFixed(2) + '%');
        hi.style.opacity = .75 * e;
      }
    }, { M, fin: 0 });
  },
}));

// Fond halo + trame : halo d'accent flou en bas du cadre et trame de points.
// Entrée : le halo monte du bas (20 % de sa hauteur) et la trame apparaît (M.dur, M.easeIn).
// Vie : le halo respire (échelle 1 → 1,1, opacité 75 → 100 %, période 6 s) et glisse de ±4 % du cadre ;
// la trame dérive vers le bas de 4 px/s, en boucle sur son pas de 8 px (derive = false : trame immobile).
// Sortie : le halo redescend à 40 % (M.easeOut). Force du halo = --halo-strength, points = --dot.
MotionLib.register('fond-halo-trame', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond halo + trame', duree: 8,
  use: 'Style néon : halo accent en bas et trame de points',
  desc: 'Halo accent flou en bas du cadre qui monte (M.dur), respire (×1,1, période 6 s) et glisse de ±4 % ; trame de points qui dérive de 4 px/s vers le bas ; sortie à 40 %. Force du halo = --halo-strength, au moins « halo » % (25) ; points = --dot (texte à 22 % sur fond clair).',
  params: { derive: true, halo: 25 },   // halo = force minimale du halo en % (le style peut monter au-dessus via --halo-strength)
  html: '<div class="fd"><i class="fd-halo"></i><i class="fd-dots"></i></div>',
  build(r, tl, T, p, M) {
    const halo = r.querySelector('.fd-halo'), dots = r.querySelector('.fd-dots'), D = span(r, tl, 8), W = r.clientWidth || 480;
    // Force du halo : --halo-strength du style, jamais sous « halo » % (sinon un style à 0 % ne laisse qu'une trame presque blanche)
    const hs = Math.max(parseFloat(T('--halo-strength')) || 0, Math.max(0, +p.halo || 0)), clair = fondClair();
    halo.style.background = `radial-gradient(closest-side,color-mix(in srgb,var(--accent) ${hs}%,transparent),transparent)`;
    // Fond clair : points couleur texte à 22 %, opacité 0,8 (--dot clair est presque la couleur du fond)
    if (clair) dots.style.backgroundImage = 'radial-gradient(color-mix(in srgb,var(--text) 22%,transparent) .8px,transparent 1.1px)';
    const DO = clair ? .8 : .5;
    halo.style.transform = 'none'; gsap.set(halo, { xPercent: -50 });   // centrage de .fd-halo repris par GSAP (sinon compté deux fois)
    vie(tl, D, (t, e) => {
      const b = .5 - .5 * Math.cos(2 * Math.PI * t / 6);
      gsap.set(halo, { yPercent: 20 * (1 - e), x: W * .04 * Math.sin(2 * Math.PI * t / 11), scale: 1 + .1 * b, opacity: e * (.75 + .25 * b) });
      gsap.set(dots, { y: p.derive ? 4 * t % 8 : 0, opacity: DO * (.3 + .7 * e) });
    }, { M, fin: .4 });
  },
}));

// Fond projecteur : un faisceau de lumière neutre tombe du haut sur le fond du style, avec sa tache au sol.
// Entrée : le projecteur s'allume, le faisceau s'ouvre (largeur 60 → 100 %, M.dur, M.easeIn).
// Vie : le faisceau balance de ±5° autour de son point d'accroche (période 6 s), la tache le suit (±5 % du cadre) ;
// faisceau et tache respirent ensemble (largeur ±5 %, échelle ±10 %, intensité 70 → 100 %, souffle en triangle de 4 s). Sortie : la lumière baisse à 40 % (M.easeOut).
// Fond sombre : lumière couleur du texte ; fond clair : une lumière blanche ne se verrait pas, gélatine couleur d'accent et vignette plus marquée.
MotionLib.register('fond-projecteur', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond projecteur', duree: 8,
  use: 'Mettre un sujet en scène au centre, intro, titre',
  desc: 'Faisceau neutre (texte à 16 → 0 %) et tache de lumière (11 %) tombés du haut ; allumage M.dur (faisceau 60 → 100 %), balancement ±5° (6 s), respiration ±10 % (triangle de 4 s), vignette ; sortie à 40 %.',
  params: { faisceau: true },
  html: p => `<div class="fd fd-proj">${p.faisceau ? '<i class="fd-beam"><b></b></i>' : ''}<i class="fd-spot"></i><i class="vg"></i></div>`,
  build(r, tl, _T, p, M) {
    const fd = r.querySelector('.fd'), beam = r.querySelector('.fd-beam'), spot = r.querySelector('.fd-spot'), vg = r.querySelector('.vg');
    const D = span(r, tl, 8), W = r.clientWidth || 480, clair = fondClair();
    fd.style.setProperty('--lum', clair ? 'var(--accent)' : 'var(--text)');
    if (clair) vg.style.boxShadow = 'inset 0 0 140px 40px rgba(0,0,0,.16)';
    spot.style.transform = 'none'; gsap.set(spot, { xPercent: -50 });
    vie(tl, D, (t, e) => {
      // Souffle en triangle (période 4 s, vitesse constante) : la lumière ne marque jamais d'arrêt, même quand le balancement s'inverse
      const sw = Math.sin(2 * Math.PI * t / 6), br = 1 - 2 * Math.abs(((t / 2) % 2) - 1);
      if (beam) gsap.set(beam, { rotation: 5 * sw, scaleX: (.6 + .4 * e) * (1 + .05 * br), opacity: e * (.85 + .15 * br) });
      gsap.set(spot, { x: -W * .05 * sw, scale: 1 + .1 * br, opacity: e * (.85 + .15 * br) });
      vg.style.opacity = .5 + .5 * e;
    }, { M, fin: .4 });
  },
}));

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
    // Style sombre : clair-obscur (mur dans la pénombre, flaque, coins au noir du style) ; style clair : high-key (mur blanc, HDRI, flaque douce)
    const L = clair ? { wash: 1.1, key: 1.2, back: .9, env: .18 } : { wash: 3, key: 4, back: 2.4, env: .05 };
    r.querySelector('.st-vg').style.setProperty('--vgk', clair ? '.2' : '.45');
    // Vertical (9:16) : caméra reculée (÷ √aspect, 7,5 → 10 en 9:16) pour garder mur, arrondi et sol dans le cadre étroit
    const D = span(r, tl, 8), dolly = Math.min(.9, .15 * D), z0 = 7.5 / Math.sqrt(Math.min(1, cam.aspect));
    vie(tl, D, (t, e) => {
      scene.environmentIntensity = L.env * e;
      wash.intensity = L.wash * Math.PI * e; key.intensity = L.key * Math.PI * e; back.intensity = L.back * Math.PI * e;
      // La flaque de lumière glisse de ±0,8 (période 9 s), le halo de ±0,7 (7 s), le lavage du mur de ±0,9 (8 s) : le studio vit même caméra presque immobile
      key.target.position.x = .8 * Math.sin(2 * Math.PI * t / 9); wash.target.position.x = .9 * Math.sin(2 * Math.PI * t / 8 + 2); back.target.position.x = -.7 * Math.sin(2 * Math.PI * t / 7 + 1);
      cam.position.set(.4 * Math.sin(2 * Math.PI * t / 12), .6 + .3 * (1 - Math.min(1, e + (t > D / 2 ? 1 : 0))), z0 - dolly * t / D);
      cam.lookAt(0, 0, -1); draw();
    }, { M, fin: .5 });
  },
}));

// Fond uni : aplat d'une couleur du style sous n'importe quel preset.
// Entrée : la vignette et la lumière douce se posent (M.dur, M.easeIn). Vie : une lumière douce (--surface-2, 130 % du
// grand côté) dérive sur une ellipse de 9 % × 7 % du cadre et respire (±6 %), la vignette respire (60 → 100 %, triangle de 5 s) :
// assez pour que le plan ne soit jamais figé à la mesure (freezedetect), assez peu pour rester un aplat.
// Sortie : vignette et lumière retombent (M.easeOut) sur la dernière durée d'entrée du clip. Fond clair : vignette à 16 %.
MotionLib.register('fond-uni', ({ span, vie, fondClair }) => ({
  cat: 'Fonds', name: 'Fond uni', duree: 8,
  use: 'Fond neutre par défaut sous n\'importe quelle animation',
  desc: 'Aplat de la couleur du style (fond, surface ou accent) avec une lumière douce qui dérive (ellipse 9 % × 7 % du cadre, période 11 s) et une vignette qui respire (60 → 100 %, triangle de 5 s) ; entrée et sortie M.dur, sortie à 40 %.',
  params: { couleur: 'bg', vignette: true, lumiere: true },
  html: (p, esc) => `<div class="fd" style="background:var(--${esc(p.couleur)})">${p.lumiere ? '<i class="fd-lum"></i>' : ''}${p.vignette ? '<i class="vg"></i>' : ''}</div>`,
  build(r, tl, _T, p, M) {
    const vg = r.querySelector('.vg'), lum = r.querySelector('.fd-lum'), D = span(r, tl, 8);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, w = 2 * Math.PI / 11;
    if (vg && fondClair()) vg.style.boxShadow = 'inset 0 0 140px 30px rgba(0,0,0,.16)';   // sur fond clair, une vignette noire à 35 % salit l'image
    // Vignette en triangle (période 5 s, vitesse constante) : elle ne marque jamais d'arrêt, même quand la lumière s'inverse
    vie(tl, D, (t, e) => {
      if (vg) vg.style.opacity = e * (.6 + .4 * (1 - 2 * Math.abs(((t / 2.5) % 2) - 1)));
      if (lum) gsap.set(lum, { x: W * (-.12 + .09 * Math.sin(w * t)), y: H * (-.1 + .07 * Math.cos(w * t * .8)),
        scale: 1 + .06 * Math.sin(w * t * 1.7 + 1), opacity: .25 + .75 * e });
    }, { M, fin: .4 });
  },
}));

// Bandes halftone : bandes de trame d'imprimerie (points dont la taille grossit vers le centre de la bande)
// qui traversent le cadre de haut en bas.
// Entrée : les bandes apparaissent (M.dur, M.easeIn). Vie : chaque bande traverse en « traversee » s (linéaire),
// les bandes sont réparties à intervalles égaux et se suivent sans fin sur la durée du clip (position calculée du temps).
// Sortie : elles s'effacent (M.easeOut). Trame : pas 9 px, 11 rangées, points de 0,4 à 4 px de rayon, rangées en quinconce.
MotionLib.register('bandes-halftone', ({ span, vie }) => ({
  cat: 'Fonds animés', name: 'Bandes halftone', duree: 6,
  use: 'Fond de plan, texture graphique, transition douce entre deux titres',
  desc: 'Bandes de trame (pas 9 px, 11 rangées, points de 0,4 à 4 px de rayon en quinconce) qui traversent le cadre en 3 s chacune, réparties à intervalles égaux ; inclinaison réglable ; entrée et sortie M.dur.',
  params: { bandes: 2, traversee: 3, couleur: 'accent-light', angle: 0, pas: 9 },
  html: (p, esc) => {
    const n = 11, P = Math.max(4, +p.pas || 9);
    const rows = Array.from({ length: n }, (_, k) => `<b style="--r:${(.4 + (P * .45 - .4) * Math.sin(Math.PI * (k + .5) / n)).toFixed(2)}px"></b>`).join('');
    return `<div class="fd"><div class="fd-ht" style="position:absolute;--p:${P}px;--tc:var(--${esc(p.couleur)})">${`<i>${rows}</i>`.repeat(Math.max(1, Math.min(6, Math.round(+p.bandes))))}</div></div>`;
  },
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.fd-ht'), bands = [...box.children], D = span(r, tl, 6), tr = Math.max(.5, +p.traversee || 3);
    gsap.set(box, { rotation: +p.angle || 0 });
    const Hb = box.clientHeight || 340, hb = bands[0].offsetHeight || 99;
    vie(tl, D, (t, e) => {
      bands.forEach((b, i) => gsap.set(b, { y: (((t / tr + i / bands.length) % 1) * (Hb + hb)) - hb }));
      box.style.opacity = e;
    }, { M, fin: 0 });
  },
}));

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

// Fond vivant : aura de couleur qui respire et voyage, trame de points qui dérive ; la teinte glisse vers une
// seconde couleur du style par fondu entre deux auras (jamais de rotation de teinte hors palette).
// Entrée : l'aura s'ouvre (échelle .7 → 1, M.dur, M.easeIn). Vie : trajet en huit (±12 % × ±8 % du cadre, période « cycle » × 2),
// respiration (échelle ±12 %, opacité 70 → 100 %, période « cycle »), fondu vers « teinte » (0 → 60 % → 0, période « cycle » × 2),
// trame qui descend de 8 px/s. Sortie : l'aura retombe à 35 % (M.easeOut).
MotionLib.register('fond-vivant', ({ span, vie, fondClair }) => ({
  cat: 'Fonds animés', name: 'Fond vivant', duree: 8,
  use: 'Sous tous les plans : fond jamais figé, discret',
  desc: 'Aura (84 % du grand côté) qui s\'ouvre (M.dur), voyage en huit (±12 % × ±8 %), respire (±12 %, 4 s) et glisse par fondu (8 s) vers l\'accent secondaire mêlé au fond à 55 % (une seconde valeur, même si le style n\'a qu\'une couleur) ; trame de points qui descend de 8 px/s ; sortie à 35 %.',
  params: { couleur: 'accent', teinte: 'accent-2', intensite: .9, cycle: 4 },
  html: (p, esc) => `<div class="fd fd-fv"><i class="fv" style="--tc:var(--${esc(p.couleur)})"></i><i class="fv" style="--tc:color-mix(in srgb,var(--${esc(p.teinte)}) 55%,var(--bg))"></i><i class="fd-dots"></i></div>`,
  build(r, tl, _T, p, M) {
    const [a, b] = r.querySelectorAll('.fv'), dots = r.querySelector('.fd-dots'), D = span(r, tl, 8);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, P = Math.max(1, +p.cycle || 4), I = Math.max(0, +p.intensite) * (fondClair() ? .55 : 1);
    vie(tl, D, (t, e) => {
      const w = 2 * Math.PI / (2 * P), br = .5 - .5 * Math.cos(2 * Math.PI * t / P), mix = .6 * (.5 - .5 * Math.cos(w * t));
      const x = W * (.5 + .12 * Math.sin(w * t)), y = H * (.5 + .08 * Math.sin(2 * w * t)), s = (.7 + .3 * e) * (1 + .12 * br);
      gsap.set(a, { x, y, scale: s, opacity: I * e * (.7 + .3 * br) * (1 - mix) });
      gsap.set(b, { x: x + W * .03, y: y - H * .03, scale: s * 1.05, opacity: I * e * (.7 + .3 * br) * mix * 1.4 });
      gsap.set(dots, { y: 8 * t % 8, opacity: .5 * (.3 + .7 * e) });
    }, { M, fin: .35 });
  },
}));

// Fuite de lumière : nappes de lumière de pellicule qui entrent par un bord, traversent l'image et s'éteignent.
// Calque transparent à poser au-dessus d'un plan (mode écran : il ne fait qu'éclaircir).
// Entrée : la fuite fleurit depuis le bord (M.dur, M.easeIn). Vie : la nappe principale (accent clair, 120 % du grand côté)
// glisse de 105 % à 55 % du cadre, la nappe secondaire (accent secondaire) la suit en retard, le cœur blanc et la traînée
// anamorphique (170 % de large, 2 % de haut) culminent au milieu du clip ; intensité qui vacille (±12 %, sinus à 5,3 et 8,1 rad/s).
// Sortie : tout s'éteint (M.easeOut). Fond clair : mode normal à 50 % (l'écran ne se verrait pas), sans cœur blanc, traînée teintée.
MotionLib.register('fuite-de-lumiere', ({ span, vie, fondClair }) => ({
  cat: 'Lumière & overlays', name: 'Fuite de lumière', duree: 4,
  use: 'Au-dessus d\'un plan : chaleur, nostalgie, passage d\'une idée à l\'autre, ouverture ou fin de film',
  desc: 'Nappes floues (accent clair 120 %, accent secondaire 90 % du grand côté) qui entrent par un bord (M.dur), glissent de 105 → 55 % du cadre, cœur blanc et traînée anamorphique au milieu du clip, vacillement ±12 % ; sortie M.easeOut. Calque transparent en mode écran, posé volontairement sur le texte (data-layout-allow-occlusion).',
  params: { cote: 'droite', couleur: 'accent-light', intensite: .85 },
  html: (p, esc) => `<div class="fl" style="--tc:var(--${esc(p.couleur)})" data-layout-allow-occlusion>${['b', 'a', 'c', 's'].map(k => `<i class="fl-${k}" data-layout-allow-occlusion></i>`).join('')}</div>`,
  build(r, tl, _T, p, M) {
    const fl = r.querySelector('.fl'), [b, a, c, s] = fl.children, D = span(r, tl, 4), clair = fondClair();
    const W = r.clientWidth || 480, H = r.clientHeight || 270, I = Math.max(0, +p.intensite) * (clair ? .5 : 1);
    const X = f => W * (p.cote === 'gauche' ? 1 - f : f);   // abscisse depuis le bord d'entrée
    // Fond clair : mode normal ; sans cœur blanc (il ferait un anneau troué) et traînée teintée d'accent clair au lieu de blanc
    if (clair) {
      fl.style.mixBlendMode = 'normal'; c.style.display = 'none';
      s.style.background = 'radial-gradient(closest-side,color-mix(in srgb,var(--accent-light) 70%,transparent),color-mix(in srgb,var(--tc) 35%,transparent) 35%,transparent)';
    }
    vie(tl, D, (t, e) => {
      const u = t / D, peak = Math.sin(Math.PI * u), flick = 1 + .07 * Math.sin(5.3 * t) + .05 * Math.sin(8.1 * t + 1);
      const k = I * e * flick, ax = 1.05 - .5 * u, ay = .32 + .06 * Math.sin(2 * Math.PI * t / 5);
      gsap.set(a, { x: X(ax), y: H * ay, scale: .8 + .25 * u, opacity: k * (.75 + .25 * peak) });
      gsap.set(b, { x: X(ax + .22), y: H * (.78 - .08 * u), scale: .9 + .2 * peak, opacity: k * .7 });
      gsap.set(c, { x: X(ax - .06), y: H * (ay + .02), scale: .6 + .5 * peak, opacity: k * peak });
      gsap.set(s, { x: X(ax - .04), y: H * (ay + .02), scaleX: .5 + .6 * peak, opacity: k * peak * peak * .9 });
    }, { M, fin: 0 });
  },
}));

// Reflet qui balaie : un reflet en biais traverse les lettres d'une phrase (le fond n'est jamais touché).
// Entrée : la phrase monte de 10 px en se nettoyant d'un flou de 6 px (M.dur, M.easeIn).
// Vie : push-in lent (1,2 % par seconde, au plus 6 %, linéaire) ; reflet de « balayage » s, puis « pause » s, répété tant qu'il reste du temps ;
// le mot clé s'illumine quand le reflet passe dessus et garde un halo qui respire (6 ± 5 px). Sortie : la phrase monte de 8 px et s'efface (M.easeOut).
// Fond clair : le reflet prend la couleur d'accent (un reflet blanc effacerait les lettres).
MotionLib.register('reflet-qui-balaie', ({ span, vie, fondClair }) => ({
  cat: 'Lumière & overlays', name: 'Reflet qui balaie', duree: 4,
  use: 'Mettre un mot ou une promesse en valeur, plan de fin, slogan',
  desc: 'Phrase de 34 px (réf. 480×270, retour à la ligne équilibré en 9:16) qui entre en 10 px et 6 px de flou (M.dur) ; reflet en biais de 105° (1,2 s, power2.inOut) puis 1 s de pause, répété ; mot clé qui s\'illumine au passage et garde un halo de 6 ± 5 px qui respire ; push-in 1,2 %/s (≤ 6 %) ; sortie M.easeOut.',
  params: { texte: 'Mettez en ', accent: 'lumière', balayage: 1.2, pause: 1 },
  signature: { ease: 'power2.inOut', raison: 'Un reflet sur une surface courbe accélère puis ralentit : il doit glisser, pas défiler.' },
  html: (p, esc) => `<div class="rq"><div class="rq-t">${esc(p.texte)}<span class="gv-a">${esc(p.accent)}</span></div><div class="rq-t rq-s" aria-hidden="true" data-layout-allow-occlusion>${esc(p.texte)}<span>${esc(p.accent)}</span></div></div>`,
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.rq'), shine = r.querySelector('.rq-s'), acc = r.querySelector('.rq-t .gv-a'), D = span(r, tl, 4);
    const d = Math.min(M.dur, D / 3), sw = Math.max(.3, +p.balayage || 1.2), pause = Math.max(0, +p.pause);
    box.style.setProperty('--rqc', fondClair() ? 'color-mix(in srgb,var(--accent) 85%,#fff)' : 'rgba(255,255,255,.95)');
    tl.fromTo(box, { y: 10, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: d, ease: M.easeIn }, 0)
      .fromTo(box, { scale: 1 }, { scale: 1 + Math.min(.06, .012 * D), duration: D - d, ease: 'none' }, 0);   // push-in 1,2 %/s, au plus 6 %
    // Reflets : le premier part quand la phrase est posée, les suivants après chaque pause, jamais pendant la sortie
    for (let at = d * .8; at + sw <= D - d + .05; at += sw + pause) {
      tl.fromTo(shine, { backgroundPosition: '130% 0' }, { backgroundPosition: '-30% 0', duration: sw, ease: 'power2.inOut', immediateRender: false }, at)
        .fromTo(acc, { filter: 'brightness(1)' }, { filter: 'brightness(1.45)', duration: sw / 2, ease: 'power2.inOut', yoyo: true, repeat: 1, immediateRender: false }, at + sw * .25);
    }
    // Entre deux reflets, le mot clé garde un halo d'accent qui respire (6 ± 5 px, souffles de 2,3 et 1,3 s) : le plan n'est jamais figé
    vie(tl, D, (t, e) => { acc.style.textShadow = `0 0 ${((6 + 3 * Math.sin(2 * Math.PI * t / 2.3) + 2 * Math.sin(2 * Math.PI * t / 1.3 + 1)) * e).toFixed(2)}px color-mix(in srgb,var(--accent) 70%,transparent)`; }, { M });
    tl.to(box, { y: -8, opacity: 0, duration: d, ease: M.easeOut }, D - d);
  },
}));

// Vignette qui respire : bords du cadre assombris (ou teintés d'une couleur du style) au-dessus de l'image.
// Entrée : la vignette se referme depuis l'extérieur (échelle 1,35 → 1, opacité 0 → force, M.dur, M.easeIn).
// Vie : elle respire (échelle 1 → 1,07, période « souffle » s, sine.inOut) et son centre glisse de ±2,5 % du cadre (période 11 s).
// Sortie : elle se rouvre (échelle → 1,3) et s'efface (M.easeOut). Fond clair : force × 0,6.
MotionLib.register('vignette-respirante', ({ span, fondClair }) => ({
  cat: 'Lumière & overlays', name: 'Vignette qui respire', duree: 6,
  use: 'Au-dessus d\'un plan : recentrer le regard, ambiance ciné, tension douce sous une voix off',
  desc: 'Vignette elliptique (claire jusqu\'à 36 % du rayon, pleine à 74 %) qui se referme (échelle 1,35 → 1, M.dur), respire (+7 %, 4 s, sine.inOut) et glisse de ±2,5 % ; sortie en s\'ouvrant (M.easeOut). Noire par défaut, ou teintée (couleur = accent…).',
  params: { force: .6, couleur: '', souffle: 4 },
  signature: { ease: 'sine.inOut', raison: 'Une respiration est symétrique : inspirer et expirer à la même vitesse, sans à-coup aux extrêmes.' },
  html: (p, esc) => `<div class="vr"><i style="--vc:${p.couleur ? `var(--${esc(p.couleur)})` : '#000'}"></i></div>`,
  build(r, tl, _T, p, M) {
    const v = r.querySelector('.vr i'), D = span(r, tl, 6), d = Math.min(M.dur, D / 3), W = r.clientWidth || 480, H = r.clientHeight || 270;
    const F = Math.max(0, Math.min(1, +p.force)) * (fondClair() ? .4 : 1), S = Math.max(1, +p.souffle || 4), life = D - 2 * d;
    tl.fromTo(v, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: F, duration: d, ease: M.easeIn }, 0);
    // Respiration : un nombre entier de demi-souffles qui remplit la vie, pour finir au repos avant la sortie
    const n = Math.max(2, 2 * Math.round(life / S));
    if (life > 0) tl.to(v, { scale: 1.07, duration: life / n, ease: 'sine.inOut', yoyo: true, repeat: n - 1 }, d);
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate: () => gsap.set(v, { x: W * .025 * Math.sin(2 * Math.PI * o.t / 11), y: H * .025 * Math.sin(2 * Math.PI * o.t / 7 + 1) }) }, 0);
    tl.to(v, { scale: 1.3, opacity: 0, duration: d, ease: M.easeOut }, D - d);
  },
}));
