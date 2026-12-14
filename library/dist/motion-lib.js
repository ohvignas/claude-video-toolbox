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
    halo.style.setProperty('--hs', hs + '%');   // force lue par la règle .fd-halo de motion.css (une seule définition du halo)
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
    const L = clair ? { wash: 1.1, key: 1.2, back: .9, env: .18, hemi: 1.1 } : { wash: 3, key: 4, back: 2.4, env: .05, hemi: 0 };
    // Style clair : lumière de ciel blanche (le sol près de la caméra, hors des projecteurs, ne tombe pas au gris) et vignette légère
    const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0); scene.add(hemi);
    r.querySelector('.st-vg').style.setProperty('--vgk', clair ? '.1' : '.45');
    // Vertical (9:16) : caméra reculée (÷ √aspect, 7,5 → 10 en 9:16) pour garder mur, arrondi et sol dans le cadre étroit
    const D = span(r, tl, 8), dolly = Math.min(.9, .15 * D), z0 = 7.5 / Math.sqrt(Math.min(1, cam.aspect));
    vie(tl, D, (t, e) => {
      scene.environmentIntensity = L.env * e;
      wash.intensity = L.wash * Math.PI * e; hemi.intensity = L.hemi * e; key.intensity = L.key * Math.PI * e; back.intensity = L.back * Math.PI * e;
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

// Cadre de titre tracé : un trait lumineux arrive du coin bas gauche du cadre et dessine un cadre arrondi autour du titre ;
// une pastille se déroule, le titre sort du flou mot par mot, des traits d'impact jaillissent des coins quand le cadre se ferme.
// Entrée : tracé du cadre (power2.inOut, 0,9 s au plus) ; pastille déroulée de gauche à droite (M.dur, M.easeIn) ; mots du titre flou 12 → 0 px,
// ×1,15 → 1 (M.dur, M.easeIn, décalage M.stagger + 0,01 s) ; six traits d'impact de 0,35 em aux coins (0,25 s, M.easeIn), puis effacés.
// Vie : le halo d'accent derrière grandit et respire (×0,7 → 1,1), la lueur du trait bat (période 1,6 s), push-in 1,5 %/s (au plus 5 %).
// Sortie : le trait se rembobine vers le titre, la pastille et le titre se floutent (10 px) et s'effacent (M.easeOut).
// Le cadre est mesuré à chaque image autour du bloc titre : il suit le retour à la ligne en 9:16.
MotionLib.register('cadre-titre-trace', ({ span, vie, fr, esc }) => ({
  cat: 'Texte & titres', name: 'Cadre de titre tracé', duree: 3.5,
  use: 'Titre d\'épisode, de chapitre ou de produit présenté comme un événement',
  desc: 'Trait lumineux en dégradé d\'accent qui part du coin bas gauche et dessine un cadre arrondi (rayon 0,45 em) autour d\'une pastille (≥ --texte-min) et d\'un titre de 34 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) ; tracé power2.inOut (≤ 0,9 s) ; pastille déroulée et mots sortant d\'un flou de 12 px (M.dur, M.easeIn) ; six traits d\'impact aux coins ; halo qui respire, push-in 1,5 %/s ; sortie : trait rembobiné, flou 10 px (M.easeOut).',
  params: { badge: 'ÉPISODE 12', titre: 'Le guide du *montage*' },
  signature: { ease: 'power2.inOut', raison: 'Un trait tracé à la main part doucement, file, puis ralentit pour fermer le cadre avec précision.' },
  html: p => (fr.defs(), `<div class="tx"><i class="ct-halo"></i>
    <svg class="tx-svg" aria-hidden="true"><path class="fr-trait ct-c" d=""/>${'<path class="fr-trait ct-k" d=""/>'.repeat(6)}</svg>
    <div class="tx-col ct"><div class="ct-pill">${esc(p.badge)}</div><div class="tx-t ct-t">${fr.rich(p.titre, 'tx-a')}</div></div></div>`),
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), blk = r.querySelector('.ct'), path = r.querySelector('.ct-c'), ticks = [...r.querySelectorAll('.ct-k')];
    const pill = r.querySelector('.ct-pill'), title = r.querySelector('.ct-t'), halo = r.querySelector('.ct-halo'), D = span(r, tl, 3.5);
    const words = SplitText.create(title, { type: 'words' }).words, E = gsap.parseEase('power2.inOut'), eIn = gsap.parseEase(M.easeIn), eOut = gsap.parseEase(M.easeOut);
    const draw = Math.min(.9, D / 4), d = Math.min(M.dur, D / 4), dOut = Math.min(.45, D / 6), st = Math.min(M.stagger + .01, D * .15 / Math.max(1, words.length));
    const seg = (el, a, b, L) => { el.style.strokeDasharray = `${Math.max(0, b - a).toFixed(2)} ${(L + 10).toFixed(2)}`; el.style.strokeDashoffset = (-a).toFixed(2); };
    tl.fromTo(pill, { clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0% 0 0 round 99px)', duration: d, ease: M.easeIn }, draw * .35)
      .fromTo(words, { opacity: 0, filter: 'blur(12px)', scale: 1.15 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: d, ease: M.easeIn, stagger: st }, draw * .5)
      .fromTo(halo, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1.1, duration: D - draw, ease: 'none' }, draw * .6)
      .to([pill, title], { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(halo, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, s => {
      // Cadre autour du bloc (mesuré : police et retour à la ligne peuvent changer), départ hors cadre en bas à gauche
      const W = box.clientWidth, H = box.clientHeight, fs = parseFloat(getComputedStyle(title).fontSize) || 34, rad = .45 * fs;
      const x0 = blk.offsetLeft, y0 = blk.offsetTop, x1 = x0 + blk.offsetWidth, y1 = y0 + blk.offsetHeight;
      const sx = Math.max(4, x0 - .14 * W), f = n => n.toFixed(1);
      path.setAttribute('d', `M${f(sx)} ${f(H + 4)} C${f(sx + .02 * W)} ${f(y1 + .5 * (H - y1))} ${f(x0 - .02 * W)} ${f(y1)} ${f(x0 + rad)} ${f(y1)}`
        + ` L${f(x1 - rad)} ${f(y1)} Q${f(x1)} ${f(y1)} ${f(x1)} ${f(y1 - rad)} L${f(x1)} ${f(y0 + rad)} Q${f(x1)} ${f(y0)} ${f(x1 - rad)} ${f(y0)}`
        + ` L${f(x0 + rad)} ${f(y0)} Q${f(x0)} ${f(y0)} ${f(x0)} ${f(y0 + rad)} L${f(x0)} ${f(y1 - rad)} Q${f(x0)} ${f(y1)} ${f(x0 + rad)} ${f(y1)}`);
      const L = path.getTotalLength(), pin = E(Math.min(1, s / draw)), pout = eOut(Math.max(0, Math.min(1, (s - D + dOut) / dOut)));
      seg(path, L * pout * .985, L * pin, L);
      path.style.opacity = (.85 + .15 * Math.sin(2 * Math.PI * s / 1.6)).toFixed(3);
      // Traits d'impact : deux par coin (haut gauche, haut droit, bas droit), tirés vers l'extérieur à la fermeture du cadre
      const k = .35 * fs, g = .12 * fs, tk = eIn(Math.max(0, Math.min(1, (s - draw * .92) / .25))), fade = 1 - Math.max(0, Math.min(1, (s - draw * .92 - .3) / .4));
      [[x0, y0, -1, -1], [x1, y0, 1, -1], [x1, y1, 1, 1]].forEach(([cx, cy, ux, uy], i) => {
        [[ux, 0], [0, uy]].forEach(([vx, vy], j) => {
          const el = ticks[i * 2 + j], ax = cx + ux * g + vx * g * .5, ay = cy + uy * g + vy * g * .5;
          el.setAttribute('d', `M${f(ax)} ${f(ay)} L${f(ax + (vx + ux * .4) * k)} ${f(ay + (vy + uy * .4) * k)}`);
          seg(el, 0, k * 1.1 * tk, k * 1.1); el.style.opacity = tk > 0 ? fade.toFixed(3) : 0;   // trait vide : sinon le bout rond laisse un point
        });
      });
      gsap.set(box, { scale: 1 + Math.min(.05, .015 * s) });
    }, { M });
  },
}));

// Mise au point de titre : le titre sort du flou comme un objectif qui fait le point, encadré par des coins d'autofocus.
// Entrée : flou 16 → 0 px, échelle 1,12 → 1 (M.dur × 1,6, M.easeIn ; interlettrage fixe : il ferait changer le retour à la ligne) ; les quatre coins
// d'autofocus se resserrent de 130 % à 100 % autour du titre et passent du gris à l'accent quand le point est fait.
// Vie : push-in lent (1,5 %/s, au plus 4 %, linéaire) ; le point « respire » (flou 0 → 0,6 px → 0, période 1,8 s) et les coins battent (±3 %).
// Sortie : flou 0 → 16 px, échelle → 0,96, coins qui s'écartent à 120 % (M.easeOut).
MotionLib.register('mise-au-point-de-titre', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Mise au point de titre', duree: 3,
  use: 'Ouverture, titre de chapitre, révélation d\'un nom de produit',
  desc: 'Titre de 36 px (78 % de large au plus, coins compris dans le cadre) (réf. 480×270, ≥ --titre-min) qui sort d\'un flou de 16 px, échelle 1,12 → 1 (M.dur × 1,6, M.easeIn) ; quatre coins d\'autofocus qui se resserrent de 130 → 100 % et virent à l\'accent au point ; vie : push-in 1,5 %/s (≤ 4 %), flou qui respire (0 → 0,6 px, 1,8 s), coins qui battent ±3 % ; sortie : flou 16 px et coins à 120 % (M.easeOut).',
  params: { texte: 'Faites la *mise au point*' },
  html: p => `<div class="tx"><div class="tx-t mf-t" style="--fs:7.4cqmax;--fw:11cqw;max-width:78cqw">${fr.rich(p.texte, 'tx-a')}<div class="mf-af" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div></div>`,
  build(r, tl, T, p, M) {
    const t = r.querySelector('.mf-t'), af = r.querySelector('.mf-af'), corners = af.children, D = span(r, tl, 3);
    const dIn = Math.min(M.dur * 1.6, D * .4), dOut = Math.min(M.dur, D / 4);
    tl.fromTo(t, { opacity: 0, filter: 'blur(16px)', scale: 1.12 },
      { opacity: 1, filter: 'blur(0px)', scale: 1, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(af, { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: dIn * .8, ease: M.easeIn }, dIn * .15)
      .fromTo(corners, { borderColor: T('--muted') }, { borderColor: T('--accent-light'), duration: .12, ease: 'none' }, dIn * .85)
      .to(t, { opacity: 0, filter: 'blur(16px)', scale: .96, duration: dOut, ease: M.easeOut }, D - dOut)
      .to(af, { scale: 1.2, duration: dOut, ease: M.easeOut }, D - dOut);
    // Vie : push-in sur un conteneur parent (le titre porte déjà l'échelle d'entrée), point qui respire, coins qui battent
    const box = r.querySelector('.tx');
    vie(tl, D, (s, e) => {
      const life = Math.max(0, Math.min(1, (s - dIn) / .3)) * (s < D - dOut ? 1 : 0);
      gsap.set(box, { scale: 1 + Math.min(.04, .015 * s) });
      if (life > 0) {
        t.style.filter = `blur(${((.3 - .3 * Math.cos(2 * Math.PI * (s - dIn) / 1.8)) * life).toFixed(3)}px)`;
        gsap.set(af, { scale: 1 + .03 * Math.sin(2 * Math.PI * (s - dIn) / 1.1) * life });
      }
    }, { M });
  },
}));

// Mot en vague : les lettres sortent du flou une à une puis ondulent ; sous le mot, un trait lumineux devient une onde qui vibre avec elles.
// Entrée : lettres flou 8 → 0 px, opacité 0 → 1 (M.dur / 2 chacune, M.easeIn), 0,02 s d'écart ; le trait se dessine de gauche à droite (M.dur).
// Vie : vague sinusoïdale continue (amplitude 0,12 em, 9 rad/s, la phase court de gauche à droite de 0,55 rad par lettre),
// onde de même phase sous le mot (amplitude 0,17 em, nulle aux extrémités) ; halo d'accent derrière.
// Sortie : le tout s'efface dans un flou de 10 px (M.easeOut) pendant que la vague retombe.
MotionLib.register('mot-en-vague', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Mot en vague', duree: 3,
  use: 'Un mot d\'ambiance qui vibre : rythme, musique, flow, énergie',
  desc: 'Mot ou phrase courte de 46 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) ; lettres qui sortent d\'un flou de 8 px, 0,02 s d\'écart (M.dur / 2, M.easeIn) ; vague de 0,12 em à 9 rad/s, déphasée de 0,55 rad par lettre ; onde lumineuse en dégradé d\'accent sous le mot (0,17 em, nulle aux bouts) qui se dessine en M.dur ; sortie floue 10 px (M.easeOut).',
  params: { texte: 'Trouvez le *bon rythme*' },
  html: p => (fr.defs(), `<div class="tx"><i class="fr-halo mv-h" style="left:30%;top:25%;width:40%;height:50%"></i>
    <svg class="tx-svg" aria-hidden="true"><path class="fr-trait mv-o" d=""/></svg>
    <div class="tx-t mv-t" style="--fs:9.6cqmax;--fw:13cqw">${fr.rich(p.texte, 'tx-a')}</div></div>`),
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), t = r.querySelector('.mv-t'), o = r.querySelector('.mv-o'), D = span(r, tl, 3);
    const ch = SplitText.create(t, { type: 'words,chars' }).chars, d = Math.min(M.dur, D / 3), dOut = Math.min(M.dur, D / 4);
    const st = Math.min(.02, D * .2 / Math.max(1, ch.length));
    tl.fromTo(ch, { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: d / 2, ease: M.easeIn, stagger: st }, 0)
      .fromTo(r.querySelector('.mv-h'), { opacity: 0, scale: .7 }, { opacity: .8, scale: 1, duration: d * 2, ease: M.easeIn }, 0)
      .to(box, { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => {
      const fs = parseFloat(getComputedStyle(t).fontSize) || 40, A = .12 * fs * Math.min(1, s / .4) * e;
      ch.forEach((c, i) => gsap.set(c, { y: Math.sin(s * 9 - i * .55) * A }));
      // Onde sous le texte (mesurée à chaque image : la police peut arriver après le montage)
      const x0 = t.offsetLeft + .04 * t.offsetWidth, x1 = t.offsetLeft + .96 * t.offsetWidth, y = t.offsetTop + t.offsetHeight + .22 * fs;
      const L = x1 - x0, draw = Math.min(1, s / d);
      let path = `M${x0.toFixed(1)} ${y.toFixed(1)}`;
      for (let k = 1; k <= 60 * draw; k++) {
        const x = x0 + L * k / 60;
        path += ` L${x.toFixed(1)} ${(y + Math.sin(s * 9 - (x - x0) / (.55 * fs) * .55 * 1.8) * A * 1.4 * Math.sin(Math.PI * k / 60)).toFixed(1)}`;
      }
      o.setAttribute('d', path);
    }, { M });
  },
}));

// Mot par mot : la phrase arrive un mot après l'autre, chacun monte en sortant du flou.
// Entrée : chaque mot monte de 0,5 em (≈ 17 px à 34 px de corps), flou 6 → 0 px, opacité 0 → 1, en M.dur, M.easeIn, décalé de M.stagger.
// Vie : push-in lent (1,2 %/s, au plus 5 %, linéaire) ; le mot clé (*…*) garde un halo d'accent qui respire (0,35 ± 0,15 em, souffles de 2,1 et 1,3 s).
// Sortie : les mots remontent de 0,3 em et s'effacent dans le flou (M.easeOut), décalés de M.stagger / 2, finis à la fin du clip.
// Texte : *mot* = mot clé en accent, « / » = retour à la ligne. Taille : 7 % du grand côté, jamais sous --titre-min ; en 9:16 la phrase passe à la ligne.
MotionLib.register('mot-par-mot', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Mot par mot', duree: 3,
  use: 'Accroche, phrase clé, sous-titre dynamique, titre de plan',
  desc: 'Phrase centrée de 34 px (réf. 480×270, ≥ --titre-min, retour à la ligne équilibré en 9:16) ; chaque mot monte de 0,5 em avec un flou 6 → 0 px (M.dur, M.easeIn, décalage M.stagger) ; push-in 1,2 %/s (≤ 5 %) et halo du mot clé qui respire (0,35 ± 0,15 em) ; sortie : mots qui remontent de 0,3 em dans le flou (M.easeOut, décalage M.stagger / 2).',
  params: { texte: 'Montez une vidéo en *dix minutes*' },
  html: p => `<div class="tx"><div class="tx-t mp-t">${fr.rich(p.texte, 'tx-a')}</div></div>`,
  build(r, tl, _T, p, M) {
    const t = r.querySelector('.mp-t'), D = span(r, tl, 3), w = SplitText.create(t, { type: 'words' }).words;
    const acc = [...t.querySelectorAll('.tx-a')], n = w.length, em = parseFloat(getComputedStyle(t).fontSize) || 34;
    // Entrée et sortie tiennent dans le clip même court : décalage réduit si la phrase est longue
    const st = Math.min(M.stagger, D * .25 / Math.max(1, n - 1)), d = Math.min(M.dur, D / 3), dOut = Math.min(M.dur * .7, D / 5);
    tl.fromTo(w, { y: .5 * em, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: d, ease: M.easeIn, stagger: st }, 0)
      .fromTo(t, { scale: 1 }, { scale: 1 + Math.min(.05, .012 * D), duration: D, ease: 'none' }, 0)
      .to(w, { y: -.3 * em, opacity: 0, filter: 'blur(6px)', duration: dOut, ease: M.easeOut, stagger: st / 2 }, D - dOut - st / 2 * (n - 1));
    vie(tl, D, (s, e) => {
      const h = (.35 + .1 * Math.sin(2 * Math.PI * s / 2.1) + .05 * Math.sin(2 * Math.PI * s / 1.3 + 1)) * e;
      acc.forEach(a => { a.style.textShadow = `0 0 ${h.toFixed(3)}em var(--glow)`; });
    }, { M });
  },
}));

// Phrase en travelling : une phrase longue sur une seule ligne ; la caméra suit le mot qui arrive, les mots déjà lus passent en gris.
// Entrée : chaque mot apparaît (opacité 0 → 1, monte de 0,3 em, M.dur / 2, M.easeIn) et la ligne glisse pour le poser à 62 % de la largeur
// (0,4 s, M.easeIn) ; le pictogramme en pastille se pose avec un rebond (back.out, rotation -30° → 0).
// Au dernier mot, la caméra centre la fin de phrase qui tient dans 70 % de la largeur.
// Vie : la ligne continue de dériver lentement vers la gauche (1,5 % de la largeur par seconde) ; les mots lus deux crans plus tôt virent au gris.
// Bords du cadre en fondu (14 % à gauche, 8 % à droite) : les mots lus s'y dissolvent au lieu d'être coupés net.
// Sortie : la ligne s'efface en glissant de 6 % vers la gauche (M.easeOut).
MotionLib.register('phrase-en-travelling', ({ span, vie, fr, icon }) => ({
  cat: 'Texte & titres', name: 'Phrase en travelling', duree: 3.5,
  use: 'Phrase longue sur une ligne, énumération d\'étapes, slogan qui se lit en défilant',
  desc: 'Ligne unique de 36 px (réf. 480×270, ≥ --titre-min ; 30 px en 9:16) ; chaque mot apparaît (0,3 em, M.dur / 2, M.easeIn) et la caméra glisse pour le poser à 62 % de la largeur (0,4 s, M.easeIn) ; fin de phrase centrée au dernier mot (les mots qui précèdent s\'effacent) ; mots lus en gris (--muted) qui se dissolvent dans le bord gauche en fondu (14 %) ; pictogramme en pastille d\'accent posé avec rebond (back.out(2.5), -30° → 0) ; dérive 1,5 %/s ; sortie : glisse de 6 % et s\'efface (M.easeOut).',
  params: { texte: 'Écrivez, filmez, montez et *publiez* votre vidéo', icone: 'clapperboard', apres: 99 },
  signature: { ease: 'back.out(2.5)', raison: 'Le pictogramme se pose comme une pastille aimantée : un léger dépassement le fait claquer.' },
  html: (p, esc) => {
    // Pictogramme inséré après le « apres »-ième mot (0 = pas de pictogramme, au-delà du dernier mot = en fin de phrase)
    const words = String(p.texte).split(' '), k = Math.max(0, Math.round(+p.apres) || 0);
    const ico = p.icone && k > 0 ? ` <span class="pt-ico">${icon(esc(p.icone))}</span> ` : '';
    return `<div class="pt"><div class="pt-l" data-layout-allow-overflow>${fr.rich(words.slice(0, k || words.length).join(' '), 'tx-a')}${ico}${fr.rich(words.slice(k || words.length).join(' '), 'tx-a')}</div></div>`;
  },
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.pt'), line = r.querySelector('.pt-l'), ico = r.querySelector('.pt-ico'), D = span(r, tl, 3.5);
    const words = SplitText.create(line, { type: 'words' }).words, items = [];
    // Ordre de lecture : mots et pictogramme mêlés, dans l'ordre du texte
    line.querySelectorAll('.pt-ico, div').forEach(el => { if (el === ico || words.includes(el)) items.push(el); });
    const n = items.length, dOut = Math.min(M.dur, D / 5), step = Math.min(.22, D * .5 / n), W = () => box.clientWidth;
    gsap.set(line, { yPercent: -50 });
    // Position de caméra pour l'élément i : son bord droit à 62 % ; un mot plus large que 54 % garde son bord gauche à 8 %
    // Premier élément de la fin de phrase qui tient dans 70 % de la largeur
    const debut = () => { const last = items[n - 1], right = last.offsetLeft + last.offsetWidth; let j = n - 1; while (j > 0 && right - items[j - 1].offsetLeft <= .7 * W()) j--; return j; };
    // Dernier élément : la fin de phrase qui tient dans 70 % de la largeur est centrée (aucun mot coupé ni pris dans le fondu au repos)
    const camX = i => {
      const el = items[i], w = W();
      if (i === n - 1) { const j = debut(); return w / 2 - (items[j].offsetLeft + el.offsetLeft + el.offsetWidth) / 2; }
      return -el.offsetLeft + Math.max(.08 * w, .62 * w - el.offsetWidth);
    };
    gsap.set(items, { opacity: 0 });
    const o = { x: 0 }, cam = { x: 0 };
    items.forEach((el, i) => {
      const at = i * step;
      if (el === ico) tl.fromTo(el, { opacity: 0, scale: 0, rotation: -30 }, { opacity: 1, scale: 1, rotation: 0, duration: Math.min(.5, D / 5), ease: 'back.out(2.5)' }, at);
      else tl.fromTo(el, { opacity: 0, y: .3 * (parseFloat(getComputedStyle(line).fontSize) || 34) }, { opacity: 1, y: 0, duration: Math.min(M.dur / 2, D / 6), ease: M.easeIn }, at);
      tl.fromTo(o, { x: i ? i - 1 : 0 }, { x: i, duration: .4, ease: M.easeIn, immediateRender: false }, at);
      if (i > 1) tl.to(items[i - 2], { color: 'var(--muted)', duration: .3, ease: 'none' }, at);
    });
    // Caméra : interpolée entre les positions mesurées à chaque image (la police peut arriver après le montage), plus la dérive
    const end = (n - 1) * step + .4;
    vie(tl, D, s => {
      const i = Math.min(n - 1, Math.floor(o.x)), f = o.x - i, a = camX(i), b = camX(Math.min(n - 1, i + 1));
      cam.x = a + (b - a) * f - .015 * W() * Math.max(0, s - end);
      gsap.set(line, { x: cam.x });
      // Pendant le recadrage final, les mots qui précèdent la fin de phrase centrée s'effacent (aucun mot coupé au repos)
      const g = Math.max(0, Math.min(1, o.x - (n - 2))), j = debut();
      items.forEach((el, k) => { if (k < j && s > (n - 1) * step) el.style.opacity = (1 - g).toFixed(3); });
    }, { M });
    tl.to(line, { opacity: 0, xPercent: -6, duration: dOut, ease: M.easeOut }, D - dOut);
  },
}));

// Phrase tapée : une barre de saisie en verre, la phrase s'y tape lettre par lettre, puis on appuie sur « envoyer ».
// Entrée : la barre sort du flou (échelle 0,92 → 1, flou 8 → 0 px, M.dur, M.easeIn).
// Vie : frappe régulière (au plus 0,045 s par lettre, toute la phrase tient dans 45 % du clip), curseur d'accent qui suit la dernière lettre
// et clignote (période 0,8 s) une fois la frappe finie ; le bouton d'envoi s'enfonce (×0,9) et lance une onde (anneau ×1 → 1,25) ;
// push-in lent de la barre (1,5 %/s, au plus 5 %). Sortie : la barre monte de 0,4 em et s'efface (M.easeOut).
MotionLib.register('phrase-tapee', ({ span, vie, fr, icon }) => ({
  cat: 'Texte & titres', name: 'Phrase tapée', duree: 3.5,
  use: 'Prompt d\'IA, recherche, message de chat, « je demande à l\'outil… »',
  desc: 'Barre de saisie en verre (88 % de large au plus, coins --radius-sm) ; texte de 16 px (réf. 480×270, ≥ --texte-min, 20 px et deux lignes équilibrées en 9:16) tapé à 0,045 s/lettre au plus (≤ 45 % du clip), mot clé en accent ; curseur qui suit la frappe puis clignote (0,8 s) ; bouton d\'envoi enfoncé ×0,9 avec onde ×1,25 ; push-in 1,5 %/s ; entrée flou 8 px (M.dur, M.easeIn), sortie 0,4 em vers le haut (M.easeOut).',
  params: { texte: 'Monte-moi une vidéo de *30 secondes*', bouton: true },
  html: p => `<div class="tx"><div class="glass ty"><div class="ty-txt">${fr.rich(p.texte, 'tx-a')}<i class="ty-car"></i></div>${p.bouton ? `<div class="ty-go" style="position:relative">${icon('send')}<i class="ty-ring"></i></div>` : ''}</div></div>`,
  build(r, tl, _T, p, M) {
    const bar = r.querySelector('.ty'), txt = r.querySelector('.ty-txt'), car = r.querySelector('.ty-car'), go = r.querySelector('.ty-go'), D = span(r, tl, 3.5);
    car.remove();   // retiré pendant le découpage (SplitText ne doit pas le compter comme une lettre)
    const ch = SplitText.create(txt, { type: 'words,chars' }).chars, n = ch.length;
    txt.appendChild(car);
    const d = Math.min(M.dur, D / 4), dOut = Math.min(M.dur, D / 5), cps = Math.min(.045, D * .45 / n), t0 = d * .7, tEnd = t0 + n * cps;
    gsap.set(ch, { visibility: 'hidden' });
    tl.fromTo(bar, { scale: .92, opacity: 0, filter: 'blur(8px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: d, ease: M.easeIn }, 0);
    let shown = 0;
    vie(tl, D, s => {
      // Frappe : lettres visibles jusqu'à k (déterministe, reprend juste en cas de retour en arrière)
      const k = Math.max(0, Math.min(n, Math.floor((s - t0) / cps)));
      if (k !== shown) { ch.forEach((c, i) => { c.style.visibility = i < k ? 'visible' : 'hidden'; }); shown = k; }
      const last = ch[Math.max(0, k - 1)], fs = parseFloat(getComputedStyle(txt).fontSize) || 20;
      const x = k ? last.offsetLeft + last.offsetWidth + (last.parentNode.offsetLeft || 0) : 0, y = k ? last.offsetTop + (last.parentNode.offsetTop || 0) : 0;
      gsap.set(car, { x: x + .04 * fs, y: y + .02 * fs, opacity: s < tEnd + .1 ? 1 : (Math.floor((s - tEnd) / .4) % 2 ? 0 : 1) });
      gsap.set(bar.parentNode, { scale: 1 + Math.min(.05, .015 * s) });
    }, { M });
    if (go) {
      const at = Math.min(tEnd + .3, D - dOut - .5);
      tl.to(go, { scale: .9, duration: .1, ease: M.easeOut }, at).to(go, { scale: 1, duration: .35, ease: M.easeIn }, at + .1)
        .fromTo(go.querySelector('.ty-ring'), { opacity: .9, scale: 1 }, { opacity: 0, scale: 1.25, duration: .5, ease: M.easeIn }, at + .1);
    }
    tl.to(bar, { y: -.4 * (parseFloat(getComputedStyle(txt).fontSize) || 20), opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
  },
}));

// Phrase tapée 3D : barre de saisie en verre laqué qui flotte dans un studio (Three.js, rendu réaliste avec ombre et flou de mouvement).
// Entrée : la barre monte (-1,2 → 0), bascule de 0,7 rad à plat et grandit ×0,7 → 1 (0,7 s au plus, M.easeIn).
// Vie : la phrase se tape lettre par lettre (au plus 0,045 s par lettre, ≤ 45 % du clip, mot clé en accent clair), curseur qui clignote
// (période 0,77 s) ; le bouton d'envoi laqué s'enfonce (M.easeIn) puis remonte avec un rebond (back.out(3)) ; la barre flotte
// (±0,05 en hauteur, ±0,14 rad en lacet) et la caméra dérive (±0,25). Sortie : la barre s'envole (+2,6) en basculant (M.easeOut).
// 9:16 : barre plus étroite (2,9 au lieu de 4,8), caméra reculée pour la garder entière dans le cadre. Phrase longue : deux lignes, barre plus haute.
MotionLib.register('phrase-tapee-3d', ({ span, threeKit }) => ({
  cat: 'Texte & titres', name: 'Phrase tapée 3D', duree: 4,
  use: 'Prompt d\'IA, recherche, « je demande à l\'outil… » en version premium',
  desc: 'Barre en verre laqué 4,8 × 0,82 (2,9 de large en 9:16 ; 1,15 de haut et deux lignes si la phrase est longue), texte de corps 0,24 (≥ --texte-min) qui entre en basculant de 0,7 rad (≤ 0,7 s, M.easeIn) ; frappe ≤ 0,045 s/lettre (≤ 45 % du clip), mot clé en accent clair, curseur 0,77 s ; bouton d\'envoi laqué enfoncé puis relâché (back.out(3)) ; flottement ±0,05 et lacet ±0,14 rad, caméra qui dérive ±0,25 ; sortie : envol de 2,6 (M.easeOut). Rendu réaliste (HDRI, ombre douce, flou de mouvement).',
  params: { texte: 'Monte-moi une vidéo de *30 secondes*', lumiere: 200 },
  signature: { ease: 'back.out(3)', raison: 'Le bouton relâché remonte comme une touche à ressort : un dépassement net, puis il se pose.' },
  three: true, html: '<canvas></canvas>',
  build(r, tl, T, p, M) {
    const { THREE, scene, cam, realiste, mats, slab, face, font, seg } = threeKit(r);
    const rendu = realiste({ tourne: (+p.lumiere || 0) * Math.PI / 180 });   // lumiere = angle du studio en degrés
    const m = String(p.texte).match(/^([^*]*)\*([^*]+)\*(.*)$/) || [0, String(p.texte), '', ''];
    const A = m[1], ACC = m[2], B = m[3], FULL = A + ACC + B, D = span(r, tl, 4);
    const W = r.clientWidth || 480, H = r.clientHeight || 270, por = W < H;
    // Barre : 16:9 large (4,8), 9:16 étroite (2,9) ; deux lignes (retour au mot) si la phrase ne tient pas sur une ligne au corps de base
    const fs0 = por ? .2 : .24, BW = por ? 2.9 : 4.8, TW = BW - 1.05;
    const mc = document.createElement('canvas').getContext('2d'); mc.font = font('--font-title', 700, fs0 * 100);
    const deux = mc.measureText(FULL).width / 100 > TW - .2;
    const BH = deux ? Math.max(1.15, fs0 * 2.6 + .5) : .82, TH = BH - .14;
    const g = new THREE.Group(); scene.add(g);
    g.add(slab(BW, BH, .26, .3, mats.card()));
    // Lignes [début, fin[ dans FULL : une en 16:9 ; en 9:16, coupure au dernier espace qui tient dans la largeur (deux lignes au plus)
    const lignes = (c, maxW) => {
      if (!deux || c.measureText(FULL).width <= maxW) return [[0, FULL.length]];
      let cut = null; const re = /\s+/g; let mm;
      while ((mm = re.exec(FULL))) { if (c.measureText(FULL.slice(0, mm.index)).width <= maxW) cut = [mm.index, mm.index + mm[0].length]; else break; }
      return cut ? [[0, cut[0]], [cut[1], FULL.length]] : [[0, FULL.length]];
    };
    const txt = face(TW, TH, (c, n = 0, caret = true) => {
      // Corps .24 (16:9) ou .2 (9:16), réduit si la phrase est trop longue pour tenir (sur deux lignes au plus)
      let fs = fs0; c.font = font('--font-title', 700, fs);
      const room = deux ? (TW - .2) * 1.85 : TW - .2, w0 = c.measureText(FULL).width;
      if (w0 > room) { fs *= room / w0; c.font = font('--font-title', 700, fs); }
      c.textBaseline = 'middle';
      const ls = lignes(c, TW - .2), lh = fs * 1.3, y0 = TH / 2 - (ls.length - 1) * lh / 2;
      let cx = .1, cy = y0;
      ls.forEach(([a, b], li) => {
        let x = .1; const y = y0 + li * lh;
        if (n < a) return;
        for (let i = a; i < b && i < n; i++) {
          c.fillStyle = i >= A.length && i < A.length + ACC.length ? T('--accent-light') : T('--text');
          c.fillText(FULL[i], x, y); x += c.measureText(FULL[i]).width;
        }
        cx = x; cy = y;
      });
      if (caret) { c.fillStyle = T('--accent-light'); c.fillRect(cx + .02, cy - fs * .6, .022, fs * 1.2); }
    });
    txt.position.set(-BW / 2 + .1 + TW / 2, 0, .135); g.add(txt);
    const btn = new THREE.Group(); btn.position.set(BW / 2 - .5, 0, .13); g.add(btn);
    btn.add(slab(.58, .58, .22, .2, mats.accent()));
    const arrow = face(.58, .58, c => {
      c.strokeStyle = '#fff'; c.lineWidth = .05; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(.29, .42); c.lineTo(.29, .17); c.moveTo(.18, .27); c.lineTo(.29, .16); c.lineTo(.4, .27); c.stroke();
    });
    arrow.position.z = .112; btn.add(arrow);
    // Caméra : la barre (plus 0,8 de marge) tient dans la largeur visible, fov vertical 40°
    const camZ = Math.max(4.4, (BW + .8) / (2 * Math.tan(20 * Math.PI / 180) * (W / H)));
    const dIn = Math.min(.7, D / 5), dOut = Math.min(.55, D / 6), CPS = Math.min(.045, D * .45 / Math.max(1, FULL.length));
    const T0 = dIn * .8, Tend = T0 + FULL.length * CPS, Tpress = Math.min(Tend + .35, D - dOut - .5);
    let lastKey = '';
    const pose = t => {
      const a = seg(t, 0, dIn, M.easeIn), z = seg(t, D - dOut, dOut, M.easeOut);
      const n = Math.max(0, Math.min(FULL.length, Math.floor((t - T0) / CPS)));
      const caret = t < Tend + .05 || Math.floor(t * 2.6) % 2 === 0;
      const key = n + '|' + caret; if (key !== lastKey) { txt.userData.update(n, caret); lastKey = key; }
      const pr = seg(t, Tpress, .12, M.easeIn) * (1 - seg(t, Tpress + .12, .35, 'back.out(3)'));
      btn.position.z = .13 - pr * .1; btn.scale.setScalar(1 - pr * .08);
      g.scale.setScalar(Math.max(.001, .7 + .3 * a));
      g.position.y = (1 - a) * -1.2 + z * 2.6 + Math.sin(t * 1.6) * .05;
      g.rotation.x = (1 - a) * .7 - .1 + Math.sin(t * .9) * .04 - z * .4;
      g.rotation.y = Math.sin(t * .6) * .14 - .06;
      cam.position.set(Math.sin(t * .4) * .25, .15, camZ); cam.lookAt(0, 0, 0);
    };
    const o = { t: 0 };
    tl.fromTo(o, { t: 0 }, { t: D, duration: D, ease: 'none', onUpdate() { rendu.render(pose, o.t); } }, 0);
    rendu.render(pose, 0);
  },
}));

// Révélation avec traînée : une bande de lumière d'accent balaie le cadre et révèle un mot géant, étiré puis rendu à sa forme,
// suivi de deux copies fantômes au trait qui rattrapent le mot.
// Entrée : la bande traverse de -120 % à 380 % de sa largeur (power4.inOut, 1,1 s au plus) ; le mot part étiré ×1,5 en largeur, décalé de -12 %
// et revient à ×1 (M.dur × 1,4, M.easeIn), les fantômes (contour accent, opacité 0,6) le suivent avec 0,06 s de retard puis s'effacent.
// Vie : l'interlettrage s'ouvre lentement (style → +0,04 em, linéaire) et le mot avance (push-in 1 %/s).
// Sortie : le mot s'écrase à ×0,6 en largeur vers la droite dans un flou de 8 px, les fantômes ressortent derrière lui (M.easeOut).
MotionLib.register('revelation-avec-trainee', ({ span, esc }) => ({
  cat: 'Texte & titres', name: 'Révélation avec traînée', duree: 3,
  use: 'Un mot qui claque : titre d\'un chiffre, d\'un concept, d\'une marque, plan d\'impact',
  desc: 'Mot unique géant (≈ 80 px réf. 480×270, ≈ 65 px en 9:16, ajusté pour tenir dans 88 % de la largeur, 80 % en 9:16, ≥ --titre-min) révélé par une bande d\'accent inclinée de 14° (power4.inOut, ≤ 1,1 s) ; étirement ×1,5 → 1 et glissé de 12 % (M.dur × 1,4, M.easeIn), deux fantômes au trait accent qui suivent à 0,06 s ; vie : interlettrage +0,04 em et push-in 1 %/s ; sortie : écrasé ×0,6 vers la droite, flou 8 px (M.easeOut).',
  params: { mot: 'Impact' },
  signature: { ease: 'power4.inOut', raison: 'La bande de lumière est un coup de balai : départ lent, traversée fulgurante, freinage sec.' },
  html: p => { const m = esc(p.mot); return `<div class="tx"><div class="rv-w tx-t" style="--fs:16.5cqmax;--fw:24cqw;max-width:none"><span class="rv-g">${m}</span><span class="rv-g">${m}</span><span class="rv-m">${m}</span></div><i class="rv-band"></i></div>`; },
  build(r, tl, T, p, M) {
    const box = r.querySelector('.tx'), w = r.querySelector('.rv-w'), main = r.querySelector('.rv-m'), gh = r.querySelectorAll('.rv-g'), band = r.querySelector('.rv-band'), D = span(r, tl, 3);
    // Un seul mot ne peut pas passer à la ligne : corps réduit pour tenir dans 88 % de la largeur
    const fit = () => { const max = (box.clientWidth < box.clientHeight ? .8 : .88) * box.clientWidth, cur = w.scrollWidth; if (cur > max) w.style.fontSize = parseFloat(getComputedStyle(w).fontSize) * max / cur + 'px'; };
    fit(); document.fonts && document.fonts.ready.then(fit);
    const dIn = Math.min(M.dur * 1.4, D / 3), dOut = Math.min(M.dur, D / 4), sw = Math.min(1.1, D / 3), ls = parseFloat(T('--title-tracking')) || 0;
    tl.fromTo(band, { xPercent: -120, opacity: 1 }, { xPercent: 380, duration: sw, ease: 'power4.inOut' }, 0)
      .fromTo(main, { scaleX: 1.5, xPercent: -12, opacity: 0 }, { scaleX: 1, xPercent: 0, opacity: 1, duration: dIn, ease: M.easeIn }, sw * .3)
      .fromTo(gh, { scaleX: 1.5, xPercent: -12, opacity: .6 }, { scaleX: 1, xPercent: 0, opacity: 0, duration: dIn, ease: M.easeIn, stagger: .06 }, sw * .3 + .06)
      .fromTo(w, { letterSpacing: ls + 'em' }, { letterSpacing: ls + .04 + 'em', duration: D, ease: 'none' }, 0)
      .fromTo(box, { scale: 1 }, { scale: 1 + .01 * D, duration: D, ease: 'none' }, 0)
      .to(main, { scaleX: .6, xPercent: 14, opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .fromTo(gh, { scaleX: 1, xPercent: 0, opacity: .5 }, { scaleX: .7, xPercent: 20, opacity: 0, duration: dOut, ease: M.easeOut, stagger: .05, immediateRender: false }, D - dOut);
  },
}));

// Roulette de mots → accent : comme une machine à sous, un rouleau fait défiler des mots et s'arrête sur le mot clé en accent.
// Entrée : la phrase monte de 0,3 em et apparaît (M.dur, M.easeIn).
// Vie : le rouleau défile (power3.inOut, 38 % du clip au plus 1,5 s) avec un flou vertical proportionnel à sa vitesse (filtre SVG, 0 → 0,12 em),
// la case se resserre à la largeur du mot clé à l'arrêt (0,3 s, M.easeIn), le mot clé grossit ×1,12 → 1 et un trait d'accent se tire dessous ;
// ensuite push-in lent (1,2 %/s, au plus 4 %) et halo du mot clé qui respire. Sortie : la phrase monte de 0,3 em et s'efface (M.easeOut).
// En 9:16, la case passe sous le début de la phrase si la ligne ne tient pas.
MotionLib.register('roulette-de-mots-accent', ({ span, vie, esc }) => {
  let n = 0;   // un filtre SVG par montage (identifiant unique dans la page)
  return {
    cat: 'Texte & titres', name: 'Roulette de mots → accent', duree: 3.5,
    use: 'Lister des outils, des options ou des idées et atterrir sur le bon',
    desc: 'Phrase de 34 px (réf. 480×270, ≥ --titre-min) dont la fin est un rouleau de mots masqué en haut et en bas ; défilement power3.inOut (≤ 38 % du clip, ≤ 1,5 s) avec flou vertical proportionnel à la vitesse (≤ 0,12 em) ; arrêt sur le mot clé en accent (×1,12 → 1, M.easeIn), case resserrée à sa largeur et trait d\'accent qui se tire dessous ; push-in 1,2 %/s ; entrée et sortie de 0,3 em (M.easeIn / M.easeOut). Case sous la phrase en 9:16 si besoin.',
    params: { texte: 'Montez avec', mots: 'Premiere, DaVinci, CapCut, After Effects', accent: 'Claude' },
    signature: { ease: 'power3.inOut', raison: 'Un rouleau de machine à sous démarre, file puis freine : l\'accélération et le freinage doivent se voir.' },
    html: p => {
      const id = 'ro-f' + (++n), mots = String(p.mots).split(',').map(m => m.trim()).filter(Boolean);
      return `<div class="tx"><svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" x="-5%" y="-60%" width="110%" height="220%"><feGaussianBlur stdDeviation="0 0"/></filter></svg>
        <div class="tx-t ro"><span class="ro-pre">${esc(p.texte)}</span><span class="ro-k"><span class="ro-slot"><span class="ro-reel" style="filter:url(#${id})">${mots.map(m => `<span>${esc(m)}</span>`).join('')}<span class="tx-a ro-acc">${esc(p.accent)}</span></span></span><i class="ro-bar"></i></span></div></div>`;
    },
    build(r, tl, _T, p, M) {
      const box = r.querySelector('.tx'), t = r.querySelector('.ro'), slot = r.querySelector('.ro-slot'), reel = r.querySelector('.ro-reel'), acc = r.querySelector('.ro-acc');
      const bar = r.querySelector('.ro-bar'), blur = r.querySelector('feGaussianBlur'), D = span(r, tl, 3.5), k = reel.children.length;
      const em = () => parseFloat(getComputedStyle(t).fontSize) || 34, E = gsap.parseEase('power3.inOut');
      const d = Math.min(M.dur, D / 4), dOut = Math.min(M.dur, D / 5), t0 = d * .5, spin = Math.min(1.5, D * .38), land = t0 + spin;
      gsap.set(r.querySelector('.ro-k'), { display: 'inline-flex', flexDirection: 'column' });
      tl.fromTo(t, { y: () => .3 * em(), opacity: 0 }, { y: 0, opacity: 1, duration: d, ease: M.easeIn }, 0)
        .fromTo(acc, { scale: 1.12 }, { scale: 1, duration: Math.min(.5, D / 6), ease: M.easeIn }, land)
        .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: Math.min(.45, D / 6), ease: M.easeIn }, land + .05)
        .to(t, { y: () => -.3 * em(), opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
      vie(tl, D, (s, e) => {
        const u = Math.max(0, Math.min(1, (s - t0) / spin)), v = (E(Math.min(1, u + .01)) - E(Math.max(0, u - .01))) / .02;   // vitesse relative du rouleau
        gsap.set(reel, { yPercent: -100 * (k - 1) / k * E(u) });
        blur.setAttribute('stdDeviation', `0 ${(Math.min(.12, .04 * v) * em()).toFixed(2)}`);
        // Case : largeur du mot le plus large pendant le défilement, resserrée sur le mot clé à l'arrêt (0,3 s)
        const wMax = Math.max(...[...reel.children].map(c => c.offsetWidth)), wAcc = acc.offsetWidth, f = Math.max(0, Math.min(1, (s - land + .15) / .3));
        slot.style.width = (wMax + (wAcc - wMax) * gsap.parseEase(M.easeIn)(f)).toFixed(1) + 'px';
        gsap.set(box, { scale: 1 + Math.min(.04, .012 * s) });
        acc.style.textShadow = s > land ? `0 0 ${((.35 + .12 * Math.sin(2 * Math.PI * s / 1.7)) * e).toFixed(3)}em var(--glow)` : 'none';
      }, { M });
    },
  };
});

// Texte fantôme : la phrase arrive de la droite en sortant du flou, suivie de deux échos d'accent qui la rattrapent et s'y fondent ;
// elle tient en dérivant, puis repart vers la gauche dans le flou, les échos traînant derrière elle.
// Entrée : glisse de 60 % de sa largeur, flou 10 → 0 px (M.dur × 1,5, M.easeIn) ; échos (opacité 0,4 et 0,2) en retard de 0,08 et 0,16 s.
// Vie : dérive lente de +2 % à -2 % de sa largeur (linéaire) ; les échos restent fondus dans la phrase.
// Sortie : glisse de -60 %, flou 0 → 10 px (M.dur × 1,2, M.easeOut) ; les échos réapparaissent et suivent avec le même retard.
MotionLib.register('texte-fantome', ({ span, fr }) => ({
  cat: 'Texte & titres', name: 'Texte fantôme', duree: 3,
  use: 'Transition entre deux idées, phrase de passage, « puis… », « ensuite… »',
  desc: 'Phrase de 34 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) qui entre de 60 % de sa largeur par la droite, flou 10 → 0 px (M.dur × 1,5, M.easeIn), suivie de deux échos d\'accent (0,4 et 0,2, retards 0,08 et 0,16 s) ; dérive +2 → -2 % ; sortie vers la gauche dans le flou, échos qui traînent (M.easeOut).',
  params: { texte: 'Puis on *automatise*' },
  html: p => { const h = fr.rich(p.texte, 'tx-a'); return `<div class="tx"><div class="tx-t fa"><span class="fa-e" aria-hidden="true">${h}</span><span class="fa-e" aria-hidden="true">${h}</span><span class="fa-m">${h}</span></div></div>`; },
  build(r, tl, _T, p, M) {
    const [e2, e1, m] = r.querySelector('.fa').children, D = span(r, tl, 3);
    const dIn = Math.min(M.dur * 1.5, D / 3), dOut = Math.min(M.dur * 1.2, D / 4);
    const layers = [[m, 1, 0], [e1, .4, .08], [e2, .2, .16]];
    layers.forEach(([el, a, lag]) => {
      tl.fromTo(el, { xPercent: 60, opacity: 0, filter: 'blur(10px)' }, { xPercent: 2, opacity: a, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, lag);
      if (el !== m) tl.to(el, { opacity: 0, duration: .25, ease: M.easeOut }, lag + dIn);
      else tl.fromTo(el, { xPercent: 2 }, { xPercent: -2, duration: D - dIn - dOut, ease: 'none', immediateRender: false }, dIn);
      tl.fromTo(el, { xPercent: -2, opacity: el === m ? 1 : a }, { xPercent: -60, opacity: 0, filter: 'blur(10px)', duration: dOut - lag, ease: M.easeOut, immediateRender: false }, D - dOut + lag);
    });
  },
}));

// Titre au faisceau : petite ligne d'introduction puis titre mot par mot, posé sur un faisceau de lumière d'accent qui s'ouvre depuis le centre.
// Entrée : la petite ligne sort du flou (10 → 0 px, monte de 6 px, M.dur, M.easeIn) ; les mots du titre sortent du flou (14 → 0 px, ×1,1 → 1,
// M.dur, M.easeIn, décalage M.stagger + 0,02 s) ; les deux faisceaux s'ouvrent (scaleX 0 → 1, M.dur × 1,5, M.easeIn, 0,12 s d'écart).
// Vie : un reflet traverse les lettres (power1.inOut, 0,9 s) ; la nappe de lumière respire (×1 → 1,1, opacité 0,8 → 1, période 2,4 s) ;
// les faisceaux scintillent (largeur ±3 %) ; push-in 1,2 %/s. Sortie : le tout se floute (12 px) et s'efface (M.easeOut).
// Fond clair : le reflet prend la couleur d'accent (un reflet blanc effacerait les lettres).
MotionLib.register('titre-faisceau', ({ span, vie, fr, fondClair }) => ({
  cat: 'Texte & titres', name: 'Titre au faisceau', duree: 3.5,
  use: 'Présenter un produit, une série, un chapitre : petite ligne d\'introduction puis titre',
  desc: 'Petite ligne de 14 px (≥ --texte-min) puis titre de 36 px (réf. 480×270, ≥ --titre-min, sur deux lignes en 9:16) mot par mot (flou 14 → 0 px, ×1,1 → 1, M.dur, M.easeIn) ; faisceau d\'accent de 70 % de large + second faisceau de 44 % qui s\'ouvrent du centre (M.dur × 1,5) ; reflet qui traverse les lettres (power1.inOut, 0,9 s) ; nappe d\'accent qui respire (2,4 s) ; push-in 1,2 %/s ; sortie floue 12 px (M.easeOut).',
  params: { intro: 'Nouveau sur la chaîne', titre: 'Le montage *automatique*' },
  signature: { ease: 'power1.inOut', raison: 'Le reflet glisse sur les lettres comme sur une surface laquée : doux au départ et à l\'arrivée.' },
  html: p => `<div class="tx"><i class="fb-nappe"></i><div class="tx-col fb">
    <div class="tx-s fb-i">${fr.rich(p.intro)}</div>
    <div class="tx-t fb-tt" style="--fs:7.6cqmax;--fw:12.4cqw"><span class="fb-m">${fr.rich(p.titre, 'tx-a')}</span><span class="fb-sh" aria-hidden="true" data-layout-allow-occlusion>${fr.rich(p.titre, 'fb-no')}</span></div>
    <i class="fb-beam"></i><i class="fb-beam b2"></i></div></div>`,
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), col = r.querySelector('.fb'), nappe = r.querySelector('.fb-nappe'), beams = r.querySelectorAll('.fb-beam');
    const sh = r.querySelector('.fb-sh'), D = span(r, tl, 3.5), words = SplitText.create(r.querySelector('.fb-m'), { type: 'words' }).words;
    if (fondClair()) box.style.setProperty('--rqc', 'color-mix(in srgb,var(--accent) 85%,#fff)');
    const d = Math.min(M.dur, D / 4), dOut = Math.min(M.dur * .7, D / 5), st = Math.min(M.stagger + .02, D * .2 / Math.max(1, words.length));
    const tShine = Math.min(d * 2 + st * words.length, D - dOut - .95);
    tl.fromTo(r.querySelector('.fb-i'), { opacity: 0, filter: 'blur(10px)', y: 6 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: d, ease: M.easeIn }, 0)
      .fromTo(words, { opacity: 0, filter: 'blur(14px)', scale: 1.1 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: d, ease: M.easeIn, stagger: st }, d * .5)
      .fromTo(beams, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: (i) => i ? .6 : 1, duration: Math.min(M.dur * 1.5, D / 3), ease: M.easeIn, stagger: .12 }, d * .7)
      .fromTo(sh, { backgroundPosition: '130% 0' }, { backgroundPosition: '-30% 0', duration: .9, ease: 'power1.inOut' }, tShine)
      .to(col, { opacity: 0, filter: 'blur(12px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(nappe, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => {
      const b = .5 - .5 * Math.cos(2 * Math.PI * s / 2.4);
      if (s < D - dOut) gsap.set(nappe, { scale: (.6 + .4 * e) * (1 + .1 * b), opacity: e * (.8 + .2 * b) });
      gsap.set(beams[0], { scaleY: 1 + .3 * Math.sin(2 * Math.PI * s / .9) * e });
      gsap.set(col, { scale: 1 + Math.min(.05, .012 * s) });
      beams[0].style.width = (70 * (1 + .03 * Math.sin(2 * Math.PI * s / 1.3))).toFixed(2) + 'cqw';
    }, { M });
  },
}));

// Titre géant → phrase : les premiers mots arrivent en géant au centre du cadre, puis rétrécissent et glissent à leur place
// pour devenir le début d'une phrase dont la suite arrive mot par mot.
// Entrée : le titre géant (jusqu'à ×2,4, 86 % de la largeur au plus, 78 % en 9:16) monte de 0,6 de sa hauteur en sortant d'un flou de 10 px (M.dur, M.easeIn), tient 25 % du clip ;
// puis glisse et rétrécit jusqu'à sa place dans la phrase (power3.inOut, 0,8 s au plus) ; la suite arrive mot par mot (monte de 0,4 em, flou 6 → 0 px,
// M.dur, M.easeIn, décalage M.stagger + 0,01 s). Vie : push-in 1,2 %/s, halo du mot clé qui respire. Sortie : flou 12 px et fondu (M.easeOut).
// Les positions sont mesurées à chaque image : marche en 16:9 comme en 9:16 (où la phrase passe à la ligne).
MotionLib.register('titre-geant-phrase', ({ span, vie, fr }) => ({
  cat: 'Texte & titres', name: 'Titre géant → phrase', duree: 3.5,
  use: 'Hook d\'ouverture, accroche en deux temps : un mot choc, puis la phrase',
  desc: 'Titre géant centré (jusqu\'à ×2,4 du corps, ≤ 86 % de la largeur) qui monte et sort du flou (M.dur, M.easeIn), tient 25 % du clip, puis glisse et rétrécit à sa place de début de phrase (power3.inOut, ≤ 0,8 s) ; suite de la phrase mot par mot (0,4 em, flou 6 px, M.easeIn) ; phrase de 34 px (réf. 480×270, ≥ --titre-min, passe à la ligne en 9:16) ; push-in 1,2 %/s ; sortie floue 12 px (M.easeOut).',
  params: { titre: 'Une idée', texte: 'devient une *vidéo*' },
  signature: { ease: 'power3.inOut', raison: 'Le géant se range dans la phrase comme une caméra qui recadre : il démarre et s\'arrête en douceur.' },
  html: p => `<div class="tx"><div class="tx-t tg"><span class="tg-big">${fr.rich(p.titre, 'tx-a')}</span> <span class="tg-rest">${fr.rich(p.texte, 'tx-a')}</span></div></div>`,
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.tx'), t = r.querySelector('.tg'), big = r.querySelector('.tg-big'), D = span(r, tl, 3.5);
    const words = SplitText.create(r.querySelector('.tg-rest'), { type: 'words' }).words, acc = [...t.querySelectorAll('.tx-a')];
    const d = Math.min(M.dur, D / 5), dOut = Math.min(M.dur * .7, D / 5), hold = D * .25, move = Math.min(.8, D / 4);
    const tMove = d + hold, st = Math.min(M.stagger + .01, D * .15 / Math.max(1, words.length));
    const E = gsap.parseEase('power3.inOut'), eIn = gsap.parseEase(M.easeIn);
    gsap.set(words, { opacity: 0 });
    tl.fromTo(words, { opacity: 0, y: () => .4 * (parseFloat(getComputedStyle(t).fontSize) || 34), filter: 'blur(6px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: d * 1.2, ease: M.easeIn, stagger: st, immediateRender: false }, tMove + move * .55)
      .to(t, { opacity: 0, filter: 'blur(12px)', duration: dOut, ease: M.easeOut }, D - dOut);
    // Géant → place : FLIP mesuré à chaque image (la police et le retour à la ligne peuvent changer après le montage)
    vie(tl, D, (s, e) => {
      const W = box.clientWidth, H = box.clientHeight, bw = big.offsetWidth, bh = big.offsetHeight;
      const bx = big.offsetLeft + t.offsetLeft, by = big.offsetTop + t.offsetTop;
      const k = Math.min(2.4, (W < H ? .78 : .86) * W / bw), dx = W / 2 - (bx + bw / 2), dy = H / 2 - (by + bh / 2);
      const a = eIn(Math.min(1, s / d)), f = E(Math.max(0, Math.min(1, (s - tMove) / move)));
      gsap.set(big, { x: dx * (1 - f), y: dy * (1 - f) + (1 - a) * .6 * bh * k, scale: k + (1 - k) * f, opacity: a, filter: `blur(${(10 * (1 - a)).toFixed(2)}px)` });
      gsap.set(box, { scale: 1 + Math.min(.05, .012 * s) });
      acc.forEach(el => { el.style.textShadow = `0 0 ${((.35 + .12 * Math.sin(2 * Math.PI * s / 1.9)) * e).toFixed(3)}em var(--glow)`; });
    }, { M });
  },
}));

// Trois infos en mise au point : trois phrases courtes se succèdent en rack focus, chacune coiffée d'une pastille d'interface en verre :
// point « En direct » qui pulse, pile d'avatars qui se remplit, jours de la semaine qui s'allument. Une lumière d'accent change de place à chaque phrase.
// Chaque phrase : entrée ×1,15 → 1, flou 16 → 0 px (M.dur × 1,1, M.easeIn) ; vie : push-in 1 → 1,03 (linéaire) ; sortie ×0,9, flou 18 px
// (0,45 s au plus, M.easeOut) juste avant la suivante. Instants : « temps » (s, séparés par des virgules) ou, vide, le clip coupé en trois.
// Pastilles : onde du point « En direct » (période 0,9 s, 0 → 0,45 em) ; avatars qui se posent avec rebond (back.out(2.5)) ; jours qui passent à l'accent un à un.
MotionLib.register('trois-infos', ({ span, vie, fr, esc, icon }) => ({
  cat: 'Texte & titres', name: 'Trois infos en mise au point', duree: 6,
  use: 'Trois informations pratiques à la suite (format, invités, rythme), une à la fois',
  desc: 'Trois phrases de 30 px (réf. 480×270, ≥ --titre-min, passent à la ligne en 9:16) en rack focus (×1,15 → 1, flou 16 → 0 px, M.easeIn ; sortie ×0,9, flou 18 px, M.easeOut) ; pastilles en verre (≥ --texte-min) : point « En direct » qui pulse (0,9 s), pile de « nombre » avatars posés avec rebond (back.out(2.5)), jours qui s\'allument à l\'accent ; lumière d\'accent qui glisse de -17 % à +17 % puis au centre (M.easeIn) ; instants réglables (temps), sinon clip en trois.',
  params: { phrases: 'Tournage *en direct*;*10* invités par épisode;Un épisode / *chaque semaine*', direct: 'En direct', nombre: 10, jours: 'L,M,M,J,V', temps: '' },
  signature: { ease: 'back.out(2.5)', raison: 'Chaque avatar se pose comme une pastille qui rebondit : la pile se remplit avec du ressort.' },
  html: p => {
    const P = String(p.phrases).split(';'), n = Math.max(1, Math.min(12, Math.round(+p.nombre) || 1)), J = String(p.jours).split(',');
    const chips = [
      `<div class="t3-chip gv-win" style="position:relative"><i class="t3-live"></i><span>${esc(p.direct)}</span></div>`,
      `<div class="t3-chip gv-win" style="position:relative">${Array.from({ length: n }, (_, i) => `<i class="t3-av${i === n - 1 ? ' on' : ''}">${icon('user')}</i>`).join('')}<span class="t3-n">${n}</span></div>`,
      `<div class="t3-chip gv-win" style="position:relative;gap:.6cqmax">${J.map(j => `<i class="t3-day">${esc(j.trim())}</i>`).join('')}</div>`,
    ];
    return `<div class="tx"><i class="t3-light"></i>${P.slice(0, 3).map((s, i) => `<div class="t3"><div>${chips[i]}</div><div class="tx-t t3-p" style="--fs:6.4cqmax;--fw:11cqw">${fr.rich(s, 'tx-a')}</div></div>`).join('')}</div>`;
  },
  build(r, tl, T, p, M) {
    const box = r.querySelector('.tx'), gs = [...r.querySelectorAll('.t3')], L = r.querySelector('.t3-light'), D = span(r, tl, 6), N = gs.length;
    const TT = String(p.temps).trim() ? String(p.temps).split(',').map(Number) : gs.map((_, i) => i * D / N);
    const dIn = Math.min(M.dur * 1.1, D / N / 2.5);
    gsap.set(gs, { opacity: 0 });
    gs.forEach((g, i) => {
      const t0 = TT[i] ?? 0, t1 = i === N - 1 ? D : (TT[i + 1] ?? D), dOut = Math.min(.45, (t1 - t0) / 4), last = i === N - 1;
      tl.fromTo(g, { opacity: 0, scale: 1.15, filter: 'blur(16px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn, immediateRender: false }, t0)
        .fromTo(g, { scale: 1 }, { scale: 1.03, duration: Math.max(.1, t1 - t0 - dIn - dOut), ease: 'none', immediateRender: false }, t0 + dIn)
        .to(g, { opacity: 0, scale: .9, filter: 'blur(18px)', duration: dOut, ease: M.easeOut }, (last ? D : t1 - .05) - dOut)
        .to(L, { x: () => box.clientWidth * [-.17, .17, 0][i], duration: Math.min(.8, (t1 - t0) / 2), ease: M.easeIn }, t0);
    });
    tl.fromTo(L, { opacity: 0 }, { opacity: 1, duration: dIn, ease: M.easeIn }, 0).to(L, { opacity: 0, duration: .4, ease: M.easeOut }, D - .4);
    const [g0, g1, g2] = gs;
    const live = g0 && g0.querySelector('.t3-live');
    if (g1) {
      const av = g1.querySelectorAll('.t3-av'), seg = (TT[2] ?? D) - TT[1];
      tl.fromTo(av, { opacity: 0, scale: .4, x: -6 }, { opacity: 1, scale: 1, x: 0, duration: .3, ease: 'back.out(2.5)', stagger: Math.min(.06, seg * .4 / av.length) }, TT[1] + dIn * .3);
    }
    if (g2) {
      const days = g2.querySelectorAll('.t3-day'), seg = D - TT[2];
      tl.fromTo(days, { color: T('--muted'), backgroundColor: 'rgba(0,0,0,0)' }, { color: '#fff', backgroundColor: T('--accent'), duration: .2, ease: M.easeIn, stagger: Math.min(.22, seg * .5 / days.length) }, TT[2] + dIn * .6);
    }
    // Onde du point « En direct » : anneau qui s'élargit en continu (période 0,9 s)
    if (live) vie(tl, D, s => { const u = (s / .9) % 1; live.style.boxShadow = `0 0 0 ${(u * .45).toFixed(3)}em color-mix(in srgb,var(--success) ${Math.round(70 * (1 - u))}%,transparent),0 0 8px var(--success)`; }, { M });
  },
}));

// Volets d'infos : trois volets plein cadre qui se poussent à l'horizontale, chacun avec une illustration au trait et un texte ;
// un trait lumineux court au sol d'un volet à l'autre. 16:9 : illustration à gauche, texte à droite ; 9:16 : illustration au-dessus, texte dessous.
// Volet 1 : planète au trait qui tourne (méridiens) et trois épingles qui tombent. Volet 2 : personnages qui apparaissent un à un, compteur jusqu'au nombre.
// Volet 3 : semaine de calendrier cochée jour après jour, bulle qui se pose. Poussée de volet : 0,6 s au plus (M.easeIn) aux instants « temps »
// (s, séparés par des virgules ; vide = clip coupé en trois) ; dérive de caméra 10 px sur le clip. Épingles, personnages et bulle : back.out(2.5).
// Texte : mots qui montent de 12 px en sortant d'un flou de 8 px (M.dur × 0,75, M.easeIn). Sortie : glisse de 50 px, flou 8 px, fondu (M.easeOut).
MotionLib.register('volets-infos', ({ span, vie, fr, esc }) => ({
  cat: 'Texte & titres', name: 'Volets d\'infos', duree: 6,
  use: 'Trois informations pratiques à la suite (portée, invités, rythme), chacune illustrée',
  desc: 'Trois volets plein cadre poussés à l\'horizontale (≤ 0,6 s, M.easeIn) ; illustration au trait (planète qui tourne + épingles qui tombent ; personnages qui apparaissent et compteur ; semaine cochée + bulle) à gauche en 16:9, au-dessus en 9:16 ; texte de 30 px (réf. 480×270, ≥ --titre-min) qui sort du flou mot par mot ; trait lumineux au sol ; poses en back.out(2.5) ; sortie : glisse 50 px, flou 8 px (M.easeOut).',
  params: { textes: '*Partout* / dans le monde;*10* invités / par épisode;Un live / *chaque semaine*', nombre: 10, bulle: 'Live', jours: 'L,M,M,J,V', temps: '' },
  signature: { ease: 'back.out(2.5)', raison: 'Épingles, personnages et bulle se posent avec un petit rebond : l\'illustration a du ressort.' },
  html: p => {
    fr.defs();
    const TX = String(p.textes).split(';'), n = Math.max(1, Math.min(10, Math.round(+p.nombre) || 1)), J = String(p.jours).split(',').map(j => j.trim()).slice(0, 5);
    const ppl = Array.from({ length: n }, (_, i) => { const x = 30 + (i % 5) * 35, y = 52 + Math.floor(i / 5) * 60; return `<g class="vo-p"><circle class="${i === n - 1 ? 'fr-fill' : 'fr-ink'}" cx="${x}" cy="${y}" r="8"/><path class="fr-ink" d="M${x - 12} ${y + 30} Q${x} ${y + 6} ${x + 12} ${y + 30}"/></g>`; }).join('');
    const dx = 180 / J.length, days = J.map((j, i) => { const x = 10 + i * dx + dx * .1, w = dx * .8; return `<text class="vi-j" x="${x + w / 2}" y="44" text-anchor="middle">${esc(j)}</text><rect class="fr-ink" x="${x}" y="54" width="${w}" height="52" rx="5"/><path class="fr-trait vo-k" d="M${x + w * .22} 82 l${w * .2} ${w * .24} l${w * .38} ${-w * .46}" style="stroke-width:2.6"/>`; }).join('');
    const vol = (svg, i) => `<div class="vo-v"><svg viewBox="0 0 200 200">${svg}</svg><div class="vo-t">${fr.rich(TX[i] || '', 'tx-a')}</div></div>`;
    return `<div class="vo"><div class="vo-cam" style="width:300%">
      ${vol(`<circle class="fr-ink" cx="100" cy="100" r="64"/><ellipse class="fr-ink vo-mer" cx="100" cy="100" rx="30" ry="64"/><ellipse class="fr-ink vo-mer" cx="100" cy="100" rx="58" ry="64" style="opacity:.35"/><path class="fr-ink" d="M36 100 H164 M46 66 H154 M46 134 H154" style="stroke-width:1"/>
        ${[[72, 66], [132, 88], [92, 136]].map(([x, y]) => `<g class="vo-pin"><path class="fr-fill" d="M${x} ${y} c-9 -10 -9 -24 0 -24 c9 0 9 14 0 24z"/><circle cx="${x}" cy="${y - 16}" r="3" fill="#fff"/></g>`).join('')}`, 0)}
      ${vol(ppl + '<text class="vi-c vo-c" x="100" y="190" text-anchor="middle"></text>', 1)}
      ${vol(days + `<g class="vo-b"><path class="fr-fill" d="M50 132 H150 Q160 132 160 142 V160 Q160 170 150 170 H84 L70 182 L72 170 H50 Q40 170 40 160 V142 Q40 132 50 132Z"/><text x="100" y="157" text-anchor="middle" class="vi-bt">${esc(p.bulle)}</text></g>`, 2)}
      </div><i class="vo-sol"></i></div>`;
  },
  build(r, tl, _T, p, M) {
    const box = r.querySelector('.vo'), cam = r.querySelector('.vo-cam'), v = [...r.querySelectorAll('.vo-v')], D = span(r, tl, 6), q = s => r.querySelector(s), qa = s => [...r.querySelectorAll(s)];
    const TT = String(p.temps).trim() ? String(p.temps).split(',').map(Number) : [0, D / 3, 2 * D / 3];
    const n = qa('.vo-p').length, c = q('.vo-c'), mer = qa('.vo-mer'), eIn = gsap.parseEase(M.easeIn), push = Math.min(.6, D / 9), dOut = Math.min(.4, D / 8);
    const words = v.map(el => SplitText.create(el.querySelector('.vo-t'), { type: 'words' }).words);
    tl.fromTo(q('.vo-sol'), { scaleX: 0 }, { scaleX: 1, duration: Math.min(.6, D / 6), ease: M.easeIn }, 0);
    v.forEach((el, i) => tl.fromTo(words[i], { opacity: 0, y: 12, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: Math.min(M.dur * .75, D / 8), ease: M.easeIn, stagger: Math.min(.06, D / 60) }, (TT[i] ?? 0) + push * .3));
    const seg1 = (TT[1] ?? D) - TT[0], seg2 = (TT[2] ?? D) - (TT[1] ?? D), seg3 = D - (TT[2] ?? D);
    tl.fromTo(qa('.vo-pin'), { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: Math.min(.5, seg1 / 3), stagger: Math.min(.15, seg1 / 8), ease: 'back.out(2.5)' }, TT[0] + .2)
      .fromTo(qa('.vo-p'), { opacity: 0, scale: 0, transformOrigin: '50% 100%' }, { opacity: 1, scale: 1, duration: Math.min(.3, seg2 / 4), stagger: Math.min(.07, seg2 * .4 / n), ease: 'back.out(2.5)' }, (TT[1] ?? D) + push * .4)
      .fromTo({ k: 0 }, { k: 0 }, { k: n, duration: Math.min(.07 * n + .2, seg2 * .6), ease: 'none', onUpdate() { c.textContent = Math.round(this.targets()[0].k) + ' / ' + n; } }, (TT[1] ?? D) + push * .4)
      .fromTo(q('.vo-b'), { scale: 0, transformOrigin: '20% 100%' }, { scale: 1, duration: Math.min(.4, seg3 / 4), ease: 'back.out(2.5)' }, (TT[2] ?? D) + Math.min(1.2, seg3 * .45))
      .to(box, { opacity: 0, filter: 'blur(8px)', x: -50, duration: dOut, ease: M.easeOut }, D - dOut);
    c.textContent = '0 / ' + n;
    // Coches de la semaine : tracées une à une
    const ks = qa('.vo-k'), kAt = (TT[2] ?? D) + push * .6, kStep = Math.min(.18, seg3 * .35 / Math.max(1, ks.length));
    vie(tl, D, s => {
      const W = box.clientWidth;
      const x = TT.slice(1).reduce((acc, ti) => acc + W * eIn(Math.max(0, Math.min(1, (s - ti + .15) / push))), 0);
      gsap.set(cam, { x: -x - 10 * s / D });
      mer.forEach((m, i) => m.setAttribute('rx', (Math.abs(Math.cos(s * 1.4 + i * .9)) * 62).toFixed(2)));   // la planète tourne
      ks.forEach((k, i) => { const L = 40, u = eIn(Math.max(0, Math.min(1, (s - kAt - i * kStep) / .2))); k.style.strokeDasharray = `${(L * u).toFixed(2)} ${L + 10}`; });
    }, { M });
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

// Badge qui se pose : une pastille d'étiquette tombe sur le titre avec un rebond, un éclat la traverse, puis elle flotte légèrement.
// Entrée : le titre monte de 0,5 em en sortant du flou (M.dur × 1,1, M.easeIn) ; la pastille tombe de 4,5 hauteurs en tournant de -14° à -3° (0,75 s, rebond back.out(2.2)),
// un anneau part de son bord à l'impact et un éclat blanc la traverse (0,7 s, M.easeIn).
// Vie : flottement ±1,6 px et ±2° (périodes 3 s et 4,8 s), jamais d'arrêt. Sortie : la pastille repart vers le haut, le titre s'efface (0,4 s, M.easeOut).
MotionLib.register('badge-qui-se-pose', ({ span, vie, fr, icon, esc }) => ({
  cat: 'Interface', name: 'Badge qui se pose', duree: 3,
  use: 'Étiquette au-dessus d\'un titre (NOUVEAU, TUTO, EN DIRECT, PARTIE 2)',
  desc: 'Pastille d\'accent (icône + 3,2 cqmax de texte, ≥ --texte-min) qui tombe de 4,5 hauteurs avec rebond (0,75 s, back.out(2.2)), tourne de -14° à -3° et rayonne un anneau à l\'impact (0,6 s) ; éclat blanc qui la traverse (0,7 s) ; titre de 7 cqmax (≥ --titre-min) qui sort du flou 8 px ; flottement ±1,6 px / ±2° ; sortie vers le haut en 0,4 s (M.easeOut).',
  params: { badge: 'NOUVEAU', titre: 'Montage *automatique*', icone: 'sparkles' },
  signature: { ease: 'back.out(2.2)', raison: 'La pastille se pose comme un objet qui rebondit sur le titre : un dépassement net, puis elle s\'immobilise.' },
  html: p => `<div class="ui"><div class="bp-col"><div class="bp-fl"><div class="ui-btn bp-badge"><span class="bp-ic">${icon(p.icone)}</span><span>${esc(p.badge)}</span><i class="ui-shine bp-sh"></i></div><i class="ui-ring bp-ring"></i></div><div class="tx-t bp-t" style="--fs:7cqmax;--fw:12cqw">${fr.rich(p.titre, 'tx-a')}</div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 3), fl = q('.bp-fl'), b = q('.bp-badge'), t = q('.bp-t'), ring = q('.bp-ring'), sh = q('.bp-sh');
    const dIn = Math.min(M.dur * 1.1, D / 4), dOut = Math.min(.4, D / 5), land = .25 + .5;
    tl.fromTo(t, { opacity: 0, y: '.5em', filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .15)
      .fromTo(b, { yPercent: -450, rotation: -14, opacity: 0 }, { yPercent: 0, rotation: -3, opacity: 1, duration: .75, ease: 'back.out(2.2)' }, .25)
      .fromTo(ring, { scale: 1, opacity: 0 }, { keyframes: [{ opacity: .8, duration: .05 }, { opacity: 0, scale: 1.5, duration: .55, ease: M.easeIn }] }, land - .1)
      .fromTo(sh, { xPercent: -150 }, { xPercent: 420, duration: .7, ease: M.easeIn }, land)
      .to(b, { yPercent: -160, rotation: 6, opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut)
      .to(t, { y: '-.3em', opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(fl, { y: Math.sin(s * 2.1) * 1.6 * e, rotation: Math.sin(s * 1.3 + 1) * 2 * e }), { M });
  },
}));

// Barre d'onglets + zoom caméra : des pastilles d'onglets apparaissent une à une, la caméra zoome ×2,3 sur l'une d'elles avec un flou de mouvement ; elle s'allume, les autres s'estompent.
// Entrée : chaque pastille pousse avec rebond (back.out(2), 0,3 s d'écart). Vie : flottement individuel ±1,2 px ; zoom ×2,3 de 0,8 s (M.easeIn) avec flou de mouvement 0 → 8 → 0 px,
// la pastille choisie passe à l'accent et reçoit une coche, les autres tombent à 25 %. Sortie : retour de caméra à ×1 en s'effaçant (0,5 s, M.easeOut).
MotionLib.register('barre-d-onglets-zoom-camera', ({ span, vie, esc, icon }) => ({
  cat: 'Interface', name: 'Barre d\'onglets + zoom caméra', duree: 5,
  use: 'Mettre une option en avant parmi plusieurs (format, plateforme, offre)',
  desc: 'Pastilles de verre (texte 3,8 cqmax, ≥ --texte-min ; retour à la ligne en 9:16) qui poussent avec rebond (back.out(2), 0,3 s d\'écart) ; la caméra zoome ×2,3 sur la pastille « choix » (0,8 s, M.easeIn, centrage calculé) avec flou de mouvement 0 → 8 → 0 px ; la pastille passe à l\'accent (dégradé, coche), les autres à 25 % ; flottement ±1,2 px ; sortie : caméra à ×1 + fondu (0,5 s, M.easeOut).',
  params: { onglets: 'Shorts,Reels,Stories,TikTok', choix: 'Reels' },
  signature: { ease: 'back.out(2)', raison: 'Chaque pastille se pose avec un petit rebond, comme un bouton qui apparaît : la barre se remplit avec du ressort.' },
  html(p) {
    const E = String(p.onglets).split(',').map(s => s.trim()).filter(Boolean), hit = Math.max(0, E.indexOf(String(p.choix).trim()));
    return `<div class="ui"><div class="zc-cam"><div class="zc-pills">${E.map((e, i) => `<span class="zc-p${i === hit ? ' hit' : ''}"><i class="ui-on zc-fill"></i><span class="zc-t">${esc(e)}</span>${i === hit ? `<span class="zc-ok">${icon('check')}</span>` : ''}</span>`).join('')}</div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), cam = q('.zc-cam'), box = q('.zc-pills'), ps = [...r.querySelectorAll('.zc-p')], hit = q('.hit'), S = 2.3;
    const dOut = Math.min(.5, D / 5), tZ = Math.min(.3 * ps.length + .5, D * .35), zd = .8;
    const cx = () => box.offsetLeft + hit.offsetLeft + hit.offsetWidth / 2 - cam.clientWidth / 2, cy = () => box.offsetTop + hit.offsetTop + hit.offsetHeight / 2 - cam.clientHeight / 2;
    gsap.set(q('.zc-ok'), { scale: 0 });
    tl.fromTo(ps, { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)', stagger: .3 }, 0)
      .fromTo(cam, { scale: 1, x: 0, y: 0 }, { scale: S, x: () => -cx() * S, y: () => -cy() * S, duration: zd, ease: M.easeIn, immediateRender: false }, tZ)
      .fromTo(cam, { filter: 'blur(0px)' }, { filter: 'blur(8px)', duration: zd * .35, ease: M.easeIn, immediateRender: false }, tZ)
      .to(cam, { filter: 'blur(0px)', duration: zd * .65, ease: M.easeOut }, tZ + zd * .35)
      .fromTo(q('.hit .zc-fill'), { opacity: 0 }, { opacity: 1, duration: .3, ease: M.easeIn }, tZ + zd * .5)
      .fromTo(q('.hit .zc-t'), { color: T('--text') }, { color: '#fff', duration: .3, ease: M.easeIn }, tZ + zd * .5)
      .fromTo(q('.zc-ok'), { scale: 0 }, { scale: 1, duration: .4, ease: 'back.out(2)' }, tZ + zd * .8)
      .to(ps.filter(x => x !== hit), { opacity: .25, duration: .3, ease: M.easeIn }, tZ + zd * .5)
      .to(cam, { scale: 1, x: 0, y: 0, opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => ps.forEach((x, i) => gsap.set(x, { y: Math.sin(s * 1.9 + i * 1.7) * 1.2 * e })), { M });
  },
}));

// Carte 3D qui se pose : une carte de tableau de bord en verre arrive inclinée, se redresse en perspective puis flotte.
// Entrée : rotateX 48° → 12°, rotateZ -10° → -2°, échelle 0,8 → 1, flou 8 → 0 px (M.dur × 2, M.easeIn).
// Vie : dérive en perspective (rotateX 12° → 6°, ±4° de lacet, ±1,4 px en hauteur), compteur qui monte, barres qui poussent une à une, reflet qui traverse.
// Sortie : la carte grossit ×1,06 en s'effaçant dans le flou (0,45 s, M.easeOut).
MotionLib.register('carte-3d-qui-se-pose', ({ span, vie, esc, icon }) => ({
  cat: 'Interface', name: 'Carte 3D qui se pose', duree: 4,
  use: 'Montrer une appli, un écran, un tableau de bord en perspective',
  desc: 'Carte de verre (54 cqmax de large au plus, 88 % du cadre) en perspective 95 u : entrée rotateX 48° → 12° et rotateZ -10° → -2° (M.dur × 2, M.easeIn), puis dérive jusqu\'à 6° ; compteur de « valeur » (chiffres tabulaires, séparateur français), 8 barres qui poussent (0,05 s d\'écart), pastille d\'évolution verte ; reflet qui traverse (1 s) ; sortie ×1,06 + flou (0,45 s, M.easeOut).',
  params: { titre: 'Tableau de bord', valeur: 12480, unite: 'vues', evolution: '+18 %' },
  html: (p) => `<div class="ui"><div class="c3-persp"><div class="c3-fl"><div class="ui-g c3-card">
    <div class="c3-h"><span class="c3-ic">${icon('sparkles')}</span><span class="ui-ti c3-t">${esc(p.titre)}</span></div>
    <div class="c3-k"><b class="ui-ti ui-num c3-v">0</b><span class="c3-u">${esc(p.unite)}</span><span class="c3-d">${esc(p.evolution)}</span></div>
    <div class="c3-bars">${[.34, .5, .42, .62, .55, .78, .7, .95].map((h, i) => `<i style="height:${h * 100}%"${i === 7 ? ' class="on"' : ''}></i>`).join('')}</div>
    <div class="c3-l"></div><div class="c3-l s"></div>
    <i class="ui-sheen c3-sh"></i></div></div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), card = q('.c3-card'), fl = q('.c3-fl'), v = q('.c3-v'), bars = r.querySelectorAll('.c3-bars i');
    const dIn = Math.min(M.dur * 2, D / 3), dOut = Math.min(.45, D / 6), o = { v: 0 }, N = +p.valeur || 0;
    const nf = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    v.textContent = '0';
    tl.fromTo(card, { opacity: 0, filter: 'blur(8px)', rotationX: 48, rotationZ: -10, scale: .8 }, { opacity: 1, filter: 'blur(0px)', rotationX: 12, rotationZ: -2, scale: 1, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: M.dur, ease: M.easeIn, stagger: .05, transformOrigin: '50% 100%' }, dIn * .45)
      .fromTo(o, { v: 0 }, { v: N, duration: Math.min(1.4, D * .4), ease: M.easeIn, onUpdate: () => { v.textContent = nf(o.v); } }, dIn * .45)
      .fromTo(q('.c3-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, dIn)
      .to(card, { scale: 1.06, opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(fl, { rotationX: -6 * Math.min(1, s / D) * e, rotationY: Math.sin(s * 1.1) * 4 * e, y: Math.sin(s * 1.6) * 1.4 * e }), { M });
  },
}));

// Clic curseur + flash : le curseur arrive en courbe sur un bouton, clique, le bouton s'illumine, des ondes et des étincelles partent, le libellé passe à « validé ».
// Entrée : le bouton sort du flou (échelle 0,85 → 1, M.dur, M.easeIn) ; le curseur arrive de (+96, +62) px en suivant une courbe (0,9 s, M.easeIn).
// Vie : le bouton respire (±0,8 %, période 3,2 s) ; clic : curseur ×0,82 et bouton ×0,94 + luminosité ×1,5 (0,065 s, aller-retour), deux ondes (0,7 s), 10 étincelles (0,55 s),
// halo qui éclate ; le libellé glisse vers la coche. Sortie : le bouton se réduit ×0,96 en s'effaçant, le curseur s'éloigne (0,4 s, M.easeOut).
MotionLib.register('clic-curseur-flash', ({ span, vie, esc, icon, CURSOR }) => ({
  cat: 'Interface', name: 'Clic curseur + flash', duree: 3.5,
  use: 'Appel à l\'action, démonstration d\'un bouton (S\'abonner, Essayer, Acheter)',
  desc: 'Bouton de 26 cqmax (texte 4 cqmax, ≥ --texte-min) ; curseur de 5 u qui arrive en courbe de Bézier (0,9 s, M.easeIn) ; clic 0,13 s (curseur ×0,82, bouton ×0,94, luminosité ×1,5) ; 2 ondes décalées de 0,12 s (×1 → ×1,9), 10 étincelles (rayon 40 → 100 px, réf. 480×270), halo qui éclate ; libellé qui glisse vers « valide » avec coche ; respiration ±0,8 % ; sortie 0,4 s (M.easeOut).',
  params: { bouton: 'S\'abonner', valide: 'Abonné' },
  html: p => `<div class="ui"><div class="cf-st"><i class="ui-halo cf-halo"></i>${Array.from({ length: 10 }, () => '<i class="cf-sp"></i>').join('')}
    <div class="cf-bw"><span class="ui-btn cf-btn"><span class="cf-t1">${esc(p.bouton)}</span><span class="cf-t2">${icon('check')}${esc(p.valide)}</span></span><i class="ui-ring cf-r1"></i><i class="ui-ring cf-r2"></i><div class="cf-cur">${CURSOR}</div></div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 3.5), bw = q('.cf-bw'), btn = q('.cf-btn'), cur = q('.cf-cur'), halo = q('.cf-halo'), sp = r.querySelectorAll('.cf-sp');
    const dIn = Math.min(M.dur, D / 4), dOut = Math.min(.4, D / 6), tGo = .35, tTravel = Math.min(.9, D * .26), tClick = tGo + tTravel + .12, o = { k: 0 };
    const S = [96, 62], C = [30, 80], pos = k => [(1 - k) * (1 - k) * S[0] + 2 * (1 - k) * k * C[0], (1 - k) * (1 - k) * S[1] + 2 * (1 - k) * k * C[1]];   // Bézier quadratique vers (0, 0)
    gsap.set(cur, { opacity: 0 });
    tl.fromTo(bw, { scale: .85, opacity: 0, filter: 'blur(8px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(halo, { opacity: 0 }, { opacity: .55, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(cur, { opacity: 0 }, { opacity: 1, duration: .2, ease: M.easeIn }, tGo)
      .fromTo(o, { k: 0 }, { k: 1, duration: tTravel, ease: M.easeIn, onUpdate: () => { const [x, y] = pos(o.k); gsap.set(cur, { x, y }); } }, tGo)
      .to(cur, { scale: .82, duration: .065, ease: M.easeOut }, tClick).to(cur, { scale: 1, duration: .065, ease: M.easeIn }, tClick + .065)
      .to(btn, { scale: .94, filter: 'brightness(1.5)', duration: .065, ease: M.easeOut }, tClick).to(btn, { scale: 1, filter: 'brightness(1)', duration: .3, ease: M.easeIn }, tClick + .065)
      .fromTo(q('.cf-r1'), { scale: .9, opacity: .9 }, { scale: 1.9, opacity: 0, duration: .7, ease: M.easeIn, immediateRender: false }, tClick)
      .fromTo(q('.cf-r2'), { scale: .9, opacity: .7 }, { scale: 1.9, opacity: 0, duration: .7, ease: M.easeIn, immediateRender: false }, tClick + .12)
      .fromTo(sp, { x: (i) => Math.cos(i * .628) * 40, y: (i) => Math.sin(i * .628) * 40 * .6, rotation: (i) => i * 36 + 90, opacity: 1, scale: 1 },
        { x: (i) => Math.cos(i * .628) * 100, y: (i) => Math.sin(i * .628) * 100 * .6, opacity: 0, scale: .4, duration: .55, ease: M.easeIn, immediateRender: false }, tClick)
      .fromTo(halo, { scale: 1 }, { scale: 1.5, duration: .5, ease: M.easeIn }, tClick)
      .to(halo, { opacity: .9, duration: .06, ease: 'none' }, tClick).to(halo, { opacity: .55, duration: .5, ease: M.easeOut }, tClick + .06)
      .fromTo(q('.cf-t1'), { yPercent: 0, opacity: 1 }, { yPercent: -130, opacity: 0, duration: .3, ease: M.easeOut }, tClick + .05)
      .fromTo(q('.cf-t2'), { yPercent: 130, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: M.easeIn }, tClick + .12)
      .to(cur, { x: 34, y: 42, opacity: 0, duration: .45, ease: M.easeOut }, tClick + .5)
      .to(bw, { scale: .96, opacity: 0, filter: 'blur(6px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(halo, { opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.cf-st'), { scale: 1 + Math.sin(s * 1.96) * .008 * e }), { M });
  },
}));

// Curseur de projet : le curseur attrape la poignée d'une piste et la fait glisser d'étape en étape ; la piste se remplit, chaque étape s'allume au passage, la valeur monte.
// Entrée : la carte se redresse (rotateX 24° → 0°, échelle 0,9 → 1, flou 10 → 0 px, M.dur × 1,3, M.easeIn) ; le curseur arrive sur la poignée (0,4 s, M.easeIn).
// Vie : glissement à vitesse presque constante (60 % linéaire, 40 % M.easeIn) de « depart » à « arrivee » (s), poignée ×1,15 pendant la prise, compteur et étapes pilotés par la même progression ;
// push-in 1 → 1,03, reflet qui traverse à l'arrivée. Sortie : la carte s'efface dans le flou, le curseur s'éloigne (0,4 s, M.easeOut).
MotionLib.register('curseur-projet', ({ span, vie, esc, CURSOR }) => ({
  cat: 'Interface', name: 'Curseur de projet', duree: 5,
  use: 'Un parcours d\'étapes ou une durée que l\'on fait glisser (du script à la publication, de l\'idée au lancement)',
  desc: 'Carte de verre (66 cqmax, 90 % du cadre au plus) : titre, valeur qui monte de 0 à « valeur » (chiffres tabulaires), piste avec remplissage d\'accent et étapes sous la piste (≥ --texte-min) ; poignée blanche de 3,6 u tirée par un curseur de 5 u, glissement de « depart » à « arrivee » s (60 % linéaire + 40 % M.easeIn), étapes allumées quand la poignée les dépasse ; entrée rotateX 24° → 0° (M.dur × 1,3) ; push-in 1 → 1,03 ; sortie 0,4 s (M.easeOut).',
  params: { titre: 'Votre vidéo', etapes: 'Script,Tournage,Montage,Publication', valeur: 48, unite: 'h', depart: 1.1, arrivee: 3.7 },
  html(p) {
    const E = String(p.etapes).split(',').map(s => s.trim()).filter(Boolean), n = Math.max(2, E.length), X = i => (i / (n - 1) * 100).toFixed(2);
    return `<div class="ui"><div class="pj-persp"><div class="pj-fl"><div class="ui-g pj-card">
      <div class="pj-top"><span class="ui-ti pj-t">${esc(p.titre)}</span><span class="ui-ti ui-num pj-v"><b class="pj-n">0</b> <span class="pj-u">${esc(p.unite)}</span></span></div>
      <div class="pj-rail"><div class="pj-track"><i class="ui-on pj-fill"></i></div>
        ${E.map((e, i) => `<i class="pj-dot" style="left:${X(i)}%"></i><span class="pj-e${i === 0 ? ' f' : i === n - 1 ? ' l' : ''}${i % 2 ? ' o' : ''}" style="left:${X(i)}%;max-width:${(88 / (n - 1)).toFixed(1)}%">${esc(e)}</span>`).join('')}
        <i class="pj-h"><span class="pj-cw">${CURSOR}</span></i></div>
      <i class="ui-sheen pj-sh"></i></div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), card = q('.pj-card'), h = q('.pj-h'), fill = q('.pj-fill'), cw = q('.pj-cw'), num = q('.pj-n'), dots = [...r.querySelectorAll('.pj-dot')], es = [...r.querySelectorAll('.pj-e')], n = dots.length;
    const dOut = Math.min(.4, D / 6), dIn = Math.min(M.dur * 1.3, D / 4), a = Math.min(+p.depart || 1, D * .3), b = Math.max(a + .5, Math.min(+p.arrivee || D * .7, D - dOut - .5)), V = +p.valeur || 0, o = { k: 0 }, eIn = gsap.parseEase(M.easeIn);
    const draw = k => {
      h.style.left = (k * 100) + '%'; fill.style.transform = `scaleX(${k})`; num.textContent = Math.round(k * V);
      dots.forEach((d, i) => { const on = k >= i / (n - 1) - .001; d.classList.toggle('on', on); es[i].classList.toggle('on', on); });
    };
    draw(0);
    tl.fromTo(card, { opacity: 0, rotationX: 24, y: 6, scale: .9, filter: 'blur(10px)' }, { opacity: 1, rotationX: 0, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(cw, { x: 44, y: 52, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: .4, ease: M.easeIn }, a - .4)
      .fromTo(h, { scale: 1 }, { scale: 1.15, duration: .15, ease: M.easeIn }, a - .05)
      .fromTo(o, { k: 0 }, { k: 1, duration: b - a, ease: 'none', onUpdate: () => draw(.6 * o.k + .4 * eIn(o.k)) }, a)
      .to(h, { scale: 1, duration: .25, ease: M.easeOut }, b)
      .fromTo(q('.pj-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, b - .15)
      .to(cw, { x: 30, y: 38, opacity: 0, duration: .45, ease: M.easeOut }, b + .15)
      .to(card, { opacity: 0, scale: .97, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.pj-fl'), { scale: 1 + .03 * Math.min(1, s / D) * e, y: Math.sin(s * 1.7) * 1 * e }), { M });
  },
}));

// Équipe en cases : « avant il fallait une équipe, aujourd'hui c'est vous ». Quatre cases de métiers s'animent une à une (courbe, code, montage, barres) sous un tampon AVANT ;
// avec l'IA le tampon change, les cases rétrécissent et tournent autour d'une étincelle, puis elles sont aspirées au centre, un flash éclate et un mot géant en dégradé prend la place.
// Entrée : croix de lumière, cases (0,4 s, M.easeIn), titre et tampon (×1,7 → 1, M.easeIn). Vie : chaque case se remplit à son instant (« temps », s) ; à « ia » s orbite
// (ellipse, 1,1 rad/s, cases ×0,5) ; à « vous » s aspiration (0,6 s, M.easeIn), flash 0,3 s, mot qui sort du flou. Sortie : tout s'efface (0,35 s, M.easeOut).
MotionLib.register('equipe-en-cases', ({ span, vie, fr, esc }) => ({
  cat: 'Interface', name: 'Équipe en cases', duree: 9,
  use: 'Raconter « avant il fallait une équipe, aujourd\'hui c\'est vous » : quatre métiers qui fusionnent en un seul mot',
  desc: 'Grille de 4 cases de verre (58 cqmax, 84 % du cadre) : à chaque instant de « temps », une case s\'anime (courbe de Bézier qui se trace, 4 lignes de code, clips sous une tête de lecture, 4 barres + flèche) avec son étiquette ; tampon « AVANT » (×1,7 → 1, M.easeIn) ; à « ia » s : tampon « AUJOURD\'HUI », étincelle d\'accent, cases ×0,5 en orbite elliptique (1,1 rad/s) ; à « vous » s : aspiration au centre (0,6 s), flash 0,3 s, mot géant (22 cqmax) en dégradé et ellipse tracée ; sortie 0,35 s (M.easeOut).',
  params: { titre: 'Hier, il fallait une *équipe*', titre2: 'Aujourd\'hui, avec l\'*IA*…', tampon: 'AVANT', tampon2: 'AUJOURD\'HUI', labels: 'Graphiste,Développeur,Monteur,Marketeur', mot: 'Vous.', temps: '1.5,2.3,3.1,3.9', ia: 5, vous: 7 },
  signature: { ease: 'back.out(1.6)', raison: 'Les éléments des vignettes (points, barres, clips) se posent avec un léger rebond, comme des pièces qu\'on place à la main.' },
  html(p) {
    const L = String(p.labels).split(',').map(s => s.trim());
    const V = [
      `<path class="ec-th" d="M12 60 L38 10 M108 14 L72 62"/><path class="ec-in ec-v" pathLength="1" d="M12 60 C38 10 72 62 108 14"/><circle class="ec-pt ec-pop" cx="12" cy="60" r="3"/><circle class="ec-pt ec-pop" cx="108" cy="14" r="3"/>`,
      `<rect class="ec-ac ec-l" x="12" y="12" width="64" height="7" rx="3.5"/><rect class="ec-in ec-l" x="22" y="26" width="52" height="7" rx="3.5"/><rect class="ec-ac ec-l" x="22" y="40" width="82" height="7" rx="3.5"/><rect class="ec-in ec-l" x="12" y="54" width="38" height="7" rx="3.5"/><rect class="ec-ac ec-caret" x="56" y="52" width="2.6" height="11"/>`,
      `<rect class="ec-th" x="8" y="14" width="104" height="44" rx="5"/><rect class="ec-ac ec-clip" x="12" y="19" width="32" height="14" rx="3"/><rect class="ec-in ec-clip" x="48" y="19" width="42" height="14" rx="3"/><rect class="ec-ac ec-clip" x="30" y="38" width="48" height="14" rx="3"/><rect class="ec-ac ec-head" x="14" y="8" width="2.4" height="56" rx="1.2"/>`,
      `<rect class="ec-ac ec-bar" x="14" y="44" width="15" height="20" rx="3"/><rect class="ec-ac ec-bar" x="36" y="34" width="15" height="30" rx="3"/><rect class="ec-ac ec-bar" x="58" y="24" width="15" height="40" rx="3"/><rect class="ec-ac ec-bar" x="80" y="10" width="15" height="54" rx="3"/><path class="ec-in ec-v" pathLength="1" d="M14 38 L40 28 L62 20 L96 6 M86 6 h10 v10"/>`,
    ];
    return `<div class="ui"><div class="ec-stage">
      <div class="ec-top"><div class="tx-t ec-t1" style="--fs:5.6cqmax;--fw:9cqw">${fr.rich(p.titre, 'tx-a')}</div><div class="tx-t ec-t2" style="--fs:5.6cqmax;--fw:9cqw">${fr.rich(p.titre2, 'tx-a')}</div></div>
      <div class="ec-grid"><i class="ui-halo ec-halo"></i><i class="ec-cx ec-cx1"></i><i class="ec-cx ec-cx2"></i>${V.map((v, i) => `<div class="ec-case"><div class="ui-g ec-bx"><svg class="ec-svg" viewBox="0 0 120 72">${v}</svg><span class="ec-lab">${esc(L[i] || '')}</span></div></div>`).join('')}
        <div class="ec-st"><span class="ec-stamp ec-s1">${esc(p.tampon)}</span><span class="ec-stamp ec-s2">${esc(p.tampon2)}</span></div>
        <svg class="ec-spark" viewBox="-30 -30 60 60"><path d="M0 -26 L5 -5 L26 0 L5 5 L0 26 L-5 5 L-26 0 L-5 -5 Z"/></svg></div>
      <svg class="ec-ring" viewBox="0 0 200 80" preserveAspectRatio="none"><ellipse pathLength="1" cx="100" cy="40" rx="94" ry="32"/></svg>
      <div class="tx-t ec-mot" style="--fs:20cqmax;--fw:34cqw">${fr.rich('*' + p.mot + '*', 'tx-a')}</div><i class="ec-flash"></i></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), qa = s => [...r.querySelectorAll(s)], D = span(r, tl, 9), st = q('.ec-stage'), grid = q('.ec-grid'), cases = qa('.ec-case');
    const dOut = Math.min(.35, D / 8), IA = Math.min(+p.ia || 5, D * .6), V = Math.max(IA + 1.4, Math.min(+p.vous || 7, D - 2)), TT = String(p.temps).split(',').map(Number);
    const draw = (el, t, d = .7) => tl.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, ease: M.easeIn }, t);
    const sig = gsap.parseEase(M.easeIn), cl = v => Math.max(0, Math.min(1, v));
    // Positions d'origine des cases, relatives au centre de la grille (mesure de mise en page)
    const home = () => cases.map(c => ({ x: c.offsetLeft + c.offsetWidth / 2 - grid.clientWidth / 2, y: c.offsetTop + c.offsetHeight / 2 - grid.clientHeight / 2 }));
    qa('.ec-v').forEach(e => { e.style.strokeDasharray = '1 2'; e.style.strokeDashoffset = 1; });
    gsap.set(qa('.ec-svg > :not(.ec-caret), .ec-lab'), { opacity: 0 }); gsap.set(q('.ec-spark'), { scale: 0 }); gsap.set(q('.ec-ring'), { opacity: 0 }); gsap.set(q('.ec-ring ellipse'), { strokeDasharray: '1 2', strokeDashoffset: 1 });
    // Entrée : croix, cases, titre, tampon
    tl.fromTo(q('.ec-cx1'), { scaleX: 0 }, { scaleX: 1, duration: .6, ease: M.easeIn }, 0).fromTo(q('.ec-cx2'), { scaleY: 0 }, { scaleY: 1, duration: .6, ease: M.easeIn }, .1)
      .fromTo(qa('.ec-bx'), { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.6)', stagger: .06 }, .15)
      .fromTo(q('.ec-t1'), { opacity: 0, y: 10, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .5, ease: M.easeIn }, .05)
      .fromTo(q('.ec-s1'), { opacity: 0, scale: 1.7, rotation: -14 }, { opacity: 1, scale: 1, rotation: -7, duration: .35, ease: M.easeIn }, .55)
      .fromTo(grid, { x: 0 }, { keyframes: [{ x: 2, duration: .04 }, { x: -2, duration: .04 }, { x: 1, duration: .04 }, { x: 0, duration: .04 }], ease: 'none' }, .9);
    // Chaque métier prend vie à son instant
    cases.forEach((c, i) => {
      const t = TT[i] ?? 1.5 + i * .8, svg = c.querySelector('.ec-svg'), lab = c.querySelector('.ec-lab');
      tl.fromTo([...svg.children].filter(x => !x.classList.contains('ec-caret')), { opacity: 0 }, { opacity: 1, duration: .2, ease: M.easeIn }, t)
        .fromTo(lab, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .35, ease: 'back.out(1.6)' }, t + .1);
      if (i === 0) { draw(c.querySelector('.ec-v'), t); tl.fromTo(c.querySelectorAll('.ec-pop'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .3, ease: 'back.out(1.6)', stagger: .5 }, t + .1); }
      if (i === 1) tl.fromTo(c.querySelectorAll('.ec-l'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: .22, ease: 'none', stagger: .16 }, t);
      if (i === 2) { tl.fromTo(c.querySelectorAll('.ec-clip'), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: M.easeIn, stagger: .1 }, t); tl.fromTo(c.querySelector('.ec-head'), { x: 0 }, { x: 80, duration: Math.max(.5, IA - t), ease: 'none' }, t); }
      if (i === 3) { tl.fromTo(c.querySelectorAll('.ec-bar'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .4, ease: 'back.out(1.6)', stagger: .08 }, t); draw(c.querySelector('.ec-v'), t + .25, .5); }
    });
    // Avec l'IA : tampon, titre, croix effacée, étincelle ; V : aspiration, flash, mot géant
    tl.to(q('.ec-s1'), { y: -20, rotation: -30, opacity: 0, duration: .35, ease: M.easeOut }, IA)
      .fromTo(q('.ec-s2'), { opacity: 0, scale: 1.7, rotation: 10 }, { opacity: 1, scale: 1, rotation: -5, duration: .35, ease: M.easeIn }, IA + .2)
      .to(q('.ec-t1'), { opacity: 0, filter: 'blur(10px)', duration: .3, ease: M.easeOut }, IA)
      .fromTo(q('.ec-t2'), { opacity: 0, filter: 'blur(10px)', y: 8 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: .45, ease: M.easeIn }, IA + .15)
      .to(q('.ec-cx1'), { scaleX: 0, duration: .45, ease: M.easeOut }, IA).to(q('.ec-cx2'), { scaleY: 0, duration: .45, ease: M.easeOut }, IA)
      .to(qa('.ec-lab'), { opacity: 0, duration: .25, ease: M.easeOut }, IA)
      .fromTo(q('.ec-spark'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: .6, ease: 'back.out(1.6)' }, IA + .2)
      .fromTo(q('.ec-halo'), { opacity: 0, scale: .5 }, { opacity: 1, scale: 1.15, duration: V - IA, ease: M.easeIn }, IA + .2)
      .to([q('.ec-t2'), q('.ec-s2')], { opacity: 0, filter: 'blur(10px)', duration: .3, ease: M.easeOut }, V)
      .to(q('.ec-spark'), { scale: 2.4, opacity: 0, duration: .5, ease: M.easeOut }, V + .1)
      .fromTo(q('.ec-flash'), { opacity: 0 }, { keyframes: [{ opacity: .9, duration: .15, ease: M.easeIn }, { opacity: 0, duration: .15, ease: M.easeOut }] }, V + .5)
      .fromTo(q('.ec-mot'), { opacity: 0, scale: 1.3, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .6, ease: M.easeIn }, V + .6)
      .fromTo(q('.ec-ring'), { opacity: 0 }, { opacity: 1, duration: .1, ease: 'none' }, V + .7)
      .fromTo(q('.ec-ring ellipse'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6, ease: M.easeIn }, V + .7)
      .to(st, { opacity: 0, filter: 'blur(8px)', scale: 1.04, duration: dOut, ease: M.easeOut }, D - dOut);
    // Orbite puis aspiration, pilotées par le temps (aucun état conservé)
    let H = null;
    vie(tl, D, (s, e) => {
      H = H && H.length ? H : home();
      const k = sig(cl((s - IA) / .7)), f = sig(cl((s - V) / .6)), W = grid.clientWidth, Hh = grid.clientHeight;
      cases.forEach((c, i) => {
        const a = i * Math.PI / 2 + .6 + Math.max(0, s - IA) * 1.1, ox = Math.cos(a) * W * .42, oy = Math.sin(a) * Hh * .3, h = H[i];
        let x = h.x + (ox - h.x) * k, y = h.y + (oy - h.y) * k;
        x *= 1 - f; y *= 1 - f;
        gsap.set(c, { x: x - h.x, y: y - h.y, scale: Math.max(.001, (1 - .5 * k) * (1 - f)) });
      });
      gsap.set(q('.ec-caret'), { opacity: s < (TT[1] ?? 2.3) || s > IA ? 0 : (Math.floor(s / .25) % 2 ? 0 : 1) });
    }, { M });
  },
}));

// Onglet lumineux : un indicateur lumineux glisse d'un onglet à l'autre dans une barre de verre, l'onglet actif s'allume, un témoin en dessous suit.
// Entrée : la barre sort du flou (échelle 0,94 → 1, flou 8 → 0 px, M.dur, M.easeIn). Vie : l'indicateur saute d'onglet en onglet puis revient au premier
// (0,6 s par saut au plus, M.easeIn, léger étirement ×1,1), sa lueur respire (période 1,6 s), le témoin et le texte suivent. Sortie : la barre s'efface (0,4 s, M.easeOut).
MotionLib.register('onglet-lumineux', ({ span, vie, esc, icon }) => ({
  cat: 'Interface', name: 'Onglet lumineux', duree: 5,
  use: 'Comparer des outils, des formats, des étapes : l\'onglet actif passe de l\'un à l\'autre',
  desc: 'Barre de verre (78 cqmax, 92 % du cadre au plus) en grille de « onglets » colonnes égales (≥ --texte-min) ; indicateur à dégradé d\'accent et lueur (respiration 1,6 s) qui glisse d\'un onglet à l\'autre (0,6 s au plus, M.easeIn, étirement ×1,1), retour au premier à la fin ; texte actif blanc, autres en --muted ; témoins sous la barre ; entrée flou 8 px (M.dur), sortie 0,4 s (M.easeOut).',
  params: { onglets: 'Script,Tournage,Montage,Export' },
  html(p) {
    const E = String(p.onglets).split(',').map(s => s.trim()).filter(Boolean);
    return `<div class="ui"><div class="ot-w"><div class="ui-g ot-bar" style="--n:${E.length}"><b class="ui-on ot-ind"></b>${E.map(e => `<span class="ot-tab">${esc(e)}</span>`).join('')}</div>
      <div class="ot-dots">${E.map(() => '<i></i>').join('')}</div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), w = q('.ot-w'), ind = q('.ot-ind'), tabs = [...r.querySelectorAll('.ot-tab')], dots = [...r.querySelectorAll('.ot-dots i')], n = tabs.length;
    const dIn = Math.min(M.dur, D / 4), dOut = Math.min(.4, D / 6), t0 = dIn * .7, hop = Math.min(.6, (D - dOut - t0) / n * .7), dw = (D - dOut - t0 - hop) / n;
    const col = (i, on) => on ? '#fff' : T('--muted');
    tabs.forEach((t, j) => gsap.set(t, { color: col(j, j === 0) }));
    dots.forEach((d, j) => gsap.set(d, { opacity: j === 0 ? 1 : .3, scale: j === 0 ? 1.4 : 1 }));
    tl.fromTo(w, { opacity: 0, scale: .94, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0);
    for (let i = 1; i <= n; i++) {
      const to = i % n, from = (i - 1) % n, at = t0 + (i - 1) * dw + dw * .45;
      tl.fromTo(ind, { xPercent: from * 100 }, { xPercent: to * 100, duration: hop, ease: M.easeIn, immediateRender: !(i - 1) }, at)
        .fromTo(ind, { scaleX: 1 }, { keyframes: [{ scaleX: 1.1, duration: hop * .35, ease: M.easeIn }, { scaleX: 1, duration: hop * .65, ease: M.easeOut }], immediateRender: false }, at);
      tabs.forEach((t, j) => { if (j === to || j === from) tl.fromTo(t, { color: col(j, j === from) }, { color: col(j, j === to), duration: hop * .6, ease: M.easeIn, immediateRender: false }, at + hop * .15); });
      dots.forEach((d, j) => { if (j === to || j === from) tl.fromTo(d, { opacity: j === from ? 1 : .3, scale: j === from ? 1.4 : 1 }, { opacity: j === to ? 1 : .3, scale: j === to ? 1.4 : 1, duration: hop * .6, ease: M.easeIn, immediateRender: false }, at + hop * .15); });
    }
    tl.to(w, { opacity: 0, y: -4, filter: 'blur(6px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => { ind.style.boxShadow = `0 0 ${(8 + Math.sin(s * 3.9) * 3 * e).toFixed(2)}px var(--glow), inset 0 1px 0 rgba(255,255,255,.35)`; }, { M });
  },
}));

// Prompt qui construit une appli : à gauche (en haut en 9:16) une bulle de chat où la demande se tape, à droite (en bas) un téléphone qui se construit bloc par bloc.
// Entrée : la bulle sort du flou (M.dur, M.easeIn), le téléphone s'élève (0,6 s). Vie : frappe à 0,035 s/lettre (au plus 40 % du clip), curseur d'accent qui clignote (0,8 s) ;
// un trait de lumière relie la bulle au téléphone (0,4 s) puis les blocs de l'appli se posent un à un (0,06 s d'écart, back.out(2)) ; deux légendes se relaient en bas.
// Sortie : tout s'efface dans le flou (0,4 s, M.easeOut).
MotionLib.register('prompt-construit-appli', ({ span, vie, fr, esc, icon }) => ({
  cat: 'Interface', name: 'Prompt qui construit une appli', duree: 5.5,
  use: 'Montrer qu\'on décrit en langage naturel et que l\'IA construit (vibe coding, no-code, assistant)',
  desc: 'Bulle de verre (texte 3,4 cqmax, ≥ --texte-min) où la demande se tape (0,035 s/lettre, ≤ 40 % du clip, mot clé en accent, curseur 0,8 s) ; trait lumineux bulle → téléphone (0,4 s) ; téléphone de 21,5 u (aspect 1:2) qui se construit : barre, image, calendrier de 15 cases, bouton, 0,06 s d\'écart (back.out(2)) ; légendes de 4,4 cqmax qui se relaient ; côte à côte en 16:9, bulle au-dessus du téléphone en 9:16 ; sortie flou 0,4 s (M.easeOut).',
  params: { texte: 'Crée-moi une appli de *réservation*', bouton: 'Réserver', vous: 'Vous', legende1: 'Vous *décrivez*.', legende2: 'L\'IA *construit*.' },
  signature: { ease: 'back.out(2)', raison: 'Les blocs de l\'appli se posent un à un avec un petit rebond : la construction se sent, comme des briques qu\'on emboîte.' },
  html: p => `<div class="ui"><div class="pq-grid">
    <div class="pq-chat"><div class="ui-g pq-bub"><div class="pq-who"><i class="pq-av">${icon('user')}</i><span>${esc(p.vous)}</span></div><div class="pq-txt"></div></div></div>
    <div class="pq-link"><i class="pq-beam"></i><i class="pq-pulse"></i></div>
    <div class="ui-g pq-phone"><i class="pq-notch"></i>
      <i class="pq-b pq-bar ui-on"></i><i class="pq-b pq-img"></i>
      <div class="pq-cal">${Array.from({ length: 15 }, (_, i) => `<i class="pq-b pq-c${i === 7 ? ' on' : ''}"></i>`).join('')}</div>
      <span class="pq-b ui-btn pq-cta">${esc(p.bouton)}</span></div></div>
    <div class="pq-cap"><span class="pq-l1">${fr.rich(p.legende1, 'tx-a')}</span><span class="pq-l2">${fr.rich(p.legende2, 'tx-a')}</span></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), qa = s => [...r.querySelectorAll(s)], D = span(r, tl, 5.5), txt = q('.pq-txt'), por = r.clientWidth < r.clientHeight;
    const S = String(p.texte), plain = S.replace(/\*/g, ''), a0 = S.indexOf('*'), a1 = S.lastIndexOf('*') - 1, N = plain.length;
    const dIn = Math.min(M.dur, D / 5), dOut = Math.min(.4, D / 6), cps = Math.min(.035, D * .4 / N), t0 = dIn * .6, tEnd = t0 + N * cps;
    let last = -1;
    const show = (n, blink = 1) => {
      const part = (a, b) => esc(plain.slice(a, Math.max(a, b)));
      const head = a0 < 0 || n <= a0 ? part(0, n) : part(0, a0) + `<span class="tx-a">${part(a0, Math.min(n, a1))}</span>` + (n > a1 ? part(a1, n) : '');
      txt.innerHTML = head + `<b class="pq-ca" style="opacity:${blink}"></b><span class="pq-rest">${part(n, N)}</span>`;
    };
    const blk = qa('.pq-b'), beam = q('.pq-beam'), pulse = q('.pq-pulse'), ax = por ? 'scaleY' : 'scaleX', tL = Math.max(tEnd, .9) + .05, tB = tL + .3;
    show(0);
    gsap.set(beam, { [ax]: 0 });
    tl.fromTo(q('.pq-bub'), { opacity: 0, scale: .94, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(q('.pq-phone'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: M.easeIn }, .1)
      .fromTo(q('.pq-l1'), { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .5, ease: M.easeIn }, .3)
      .fromTo(beam, { [ax]: 0, opacity: 1 }, { [ax]: 1, duration: .4, ease: M.easeIn }, tL)
      .fromTo(pulse, { opacity: 1, [por ? 'y' : 'x']: 0 }, { [por ? 'y' : 'x']: () => (por ? beam.offsetHeight : beam.offsetWidth), opacity: 0, duration: .4, ease: M.easeIn, immediateRender: false }, tL)
      .fromTo(blk, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', stagger: Math.max(.02, Math.min(.06, (D - dOut - tB - .6) / blk.length)) }, tB)
      .to(q('.pq-l1'), { opacity: 0, y: -8, filter: 'blur(6px)', duration: .3, ease: M.easeOut }, tL)
      .fromTo(q('.pq-l2'), { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .5, ease: M.easeIn }, tL + .15)
      .fromTo(q('.pq-cta'), { scale: 1 }, { keyframes: [{ scale: 1.08, duration: .15, ease: M.easeOut }, { scale: 1, duration: .35, ease: 'back.out(2)' }] }, Math.min(tB + blk.length * .06 + .5, D - dOut - 1.2))
      .fromTo(q('.pq-phone'), { filter: 'brightness(1)' }, { keyframes: [{ filter: 'brightness(1.25)', duration: .15, ease: M.easeOut }, { filter: 'brightness(1)', duration: .5, ease: M.easeIn }] }, Math.min(tB + blk.length * .06 + .5, D - dOut - 1.2))
      .to(qa('.pq-grid, .pq-cap'), { opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => {
      const n = Math.max(0, Math.min(N, Math.floor((s - t0) / cps)));
      const on = s < tEnd + .05 ? 1 : (Math.floor((s - tEnd) / .4) % 2 ? 0 : 1);
      const key = n * 2 + on; if (key !== last) { last = key; show(n, on); }
      gsap.set(q('.pq-phone'), { rotationY: Math.sin(s * .9) * 3 * e, scale: 1 + Math.min(.03, .01 * s) * e });
    }, { M });
  },
}));

// Workflow puis publication : un déclencheur arrive, des agents IA le traitent à tour de rôle (carte allumée, indicateur qui tourne, coche « Fait »), puis la caméra glisse vers
// un téléphone où l'appli se construit ; le curseur clique « Publier », une onde de choc balaie le cadre et la pastille « En ligne » s'allume.
// Entrée : titre, déclencheur et agents sortent du flou (M.dur, M.easeIn). Vie : l'impulsion de lumière descend le rail d'agent en agent (0,22 s, 0,55 s d'écart au plus) ;
// à « tapp » s le workflow part à gauche (0,7 s, M.easeIn) et le téléphone arrive en rotation de 25° ; à « quand » s : clic (0,2 s), deux ondes ×5,5 (1 s), éclat, bouton → « En ligne ».
// Sortie : tout s'efface dans le flou (0,4 s, M.easeOut).
MotionLib.register('workflow-publication', ({ span, vie, esc, icon, CURSOR }) => ({
  cat: 'Interface', name: 'Workflow puis publication', duree: 7,
  use: 'Une automatisation par agents IA qui aboutit à une appli ou une vidéo publiée',
  desc: 'Temps 1 : déclencheur + agents (nom | tâche, séparés par « ; ») en cartes de verre de 62 cqmax (texte ≥ --texte-min) : la carte active s\'allume (liseré d\'accent, lueur), une impulsion descend le rail (0,22 s), l\'indicateur tourne 0,4 s puis la coche « fait » apparaît (back.out(3)). Temps 2 (« tapp » s) : le flux part à gauche en 0,7 s (M.easeIn), téléphone de 24 cqmax (32 en 9:16) qui arrive en rotateY 25° → 0, blocs qui se posent, curseur qui clique « Publier » à « quand » s (0,2 s, onde), 2 ondes de choc ×5,5 en 1 s + éclat, pastille « En ligne » allumée ; sortie flou 0,4 s (M.easeOut).',
  params: { label: 'Agents IA', declencheur: 'Nouvelle vidéo brute reçue', agents: 'Agent Montage|Coupe les silences;Agent Sous-titres|Transcrit et incruste;Agent Export|Prépare les formats', fait: 'Fait', appli: 'Studio', bouton: 'Publier', statut: 'En ligne', tapp: 2.7, quand: 4.6 },
  signature: { ease: 'back.out(3)', raison: 'La coche « Fait » claque avec un rebond net : chaque agent confirme sa tâche, comme un bouton qui se valide.' },
  html(p) {
    const AG = String(p.agents).split(';').map(a => a.split('|'));
    return `<div class="ui"><div class="wf-push"><div class="wf-flow">
        <div class="ui-ti wf-title">${esc(p.label)}</div>
        <div class="wf-card ui-g wf-trig"><span class="wf-ic">${icon('bell')}</span><span class="wf-tx"><b>${esc(p.declencheur)}</b></span></div>
        ${AG.map(([nom, tache]) => `<div class="wf-card ui-g wf-ag"><i class="wf-seg"><b></b></i><i class="wf-hl"></i><span class="wf-ic">${icon('bot')}</span><span class="wf-tx"><b>${esc(nom || '')}</b><em>${esc(tache || '')}</em></span>
          <span class="wf-st"><span class="wf-spin">${icon('loader-circle')}</span><span class="wf-ok">${icon('circle-check')}${esc(p.fait)}</span></span></div>`).join('')}
      </div>
      <i class="wf-wave"></i><i class="wf-wave"></i><i class="wf-flash"></i>
      <div class="wf-phone"><div class="wf-screen">
        <div class="wf-chip"><i></i>${esc(p.statut)}</div>
        <div class="wf-b ui-on wf-bar">${esc(p.appli)}</div><i class="wf-b wf-img"></i>
        <div class="wf-grid">${Array.from({ length: 8 }, (_, i) => `<i class="wf-b wf-c${i === 5 ? ' on' : ''}"></i>`).join('')}</div>
        <i class="ui-sheen wf-sh"></i></div>
        <div class="wf-pubw"><div class="ui-btn wf-pub"><span class="wf-p1">${esc(p.bouton)}</span><span class="wf-p2">${esc(p.statut)}</span></div><i class="ui-ring wf-r1"></i><i class="ui-ring wf-r2"></i></div>
        <i class="wf-isl"></i><div class="wf-cur">${CURSOR}</div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), qa = s => [...r.querySelectorAll(s)], D = span(r, tl, 7), ags = qa('.wf-ag'), n = ags.length, flow = q('.wf-flow'), phone = q('.wf-phone');
    const dIn = Math.min(M.dur, D / 6), dOut = Math.min(.4, D / 8), A = Math.min(+p.tapp || 2.7, D * .45), L = Math.max(A + 1.6, Math.min(+p.quand || 4.6, D - dOut - 1.3));
    const step = Math.min(.55, (A - .9) / Math.max(1, n)), ax = q('.wf-trig');
    gsap.set(phone, { opacity: 0 });
    tl.fromTo(q('.wf-title'), { opacity: 0, filter: 'blur(8px)', y: 6 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: dIn, ease: M.easeIn }, 0)
      .fromTo(ax, { opacity: 0, y: -10, scale: .92, filter: 'blur(8px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .1)
      .fromTo(q('.wf-trig .ml-ico'), { rotation: 0 }, { keyframes: [{ rotation: -18, duration: .08 }, { rotation: 14, duration: .08 }, { rotation: -8, duration: .08 }, { rotation: 0, duration: .08 }], transformOrigin: '50% 10%', ease: 'none' }, .45)
      .fromTo(ags, { opacity: 0, x: 12, filter: 'blur(8px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn, stagger: .07 }, .25);
    ags.forEach((a, i) => {
      const t = .6 + i * step;
      tl.fromTo(a.querySelector('.wf-seg b'), { yPercent: -110 }, { yPercent: 110, duration: .22, ease: M.easeIn }, t - .22)
        .fromTo(a.querySelector('.wf-hl'), { opacity: 0 }, { opacity: 1, duration: .2, ease: M.easeIn }, t)
        .fromTo(a.querySelector('.wf-spin'), { opacity: 0 }, { opacity: 1, duration: .1, ease: 'none' }, t)
        .fromTo(a.querySelector('.wf-spin .ml-ico'), { rotation: 0 }, { rotation: 540, duration: .4, ease: 'none' }, t)
        .to(a.querySelector('.wf-spin'), { opacity: 0, duration: .08, ease: 'none' }, t + .38)
        .fromTo(a.querySelector('.wf-ok'), { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(3)' }, t + .4)
        .to(a.querySelector('.wf-hl'), { opacity: 0, duration: .3, ease: M.easeOut }, t + .55);
    });
    // Temps 2 : le flux part, le téléphone arrive, les blocs se posent
    tl.to(flow, { x: -60, opacity: 0, filter: 'blur(10px)', duration: .7, ease: M.easeIn }, A - .2)
      .fromTo(phone, { x: 60, opacity: 0, filter: 'blur(10px)', rotationY: -25 }, { x: 0, opacity: 1, filter: 'blur(0px)', rotationY: 0, duration: .8, ease: M.easeIn, immediateRender: false }, A - .15)
      .fromTo(qa('.wf-b'), { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(3)', stagger: .04 }, A + .45)
      .fromTo(q('.wf-cur'), { x: 24, y: 30, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: .45, ease: M.easeIn }, L - .55)
      .fromTo(q('.wf-pub'), { scale: 1 }, { keyframes: [{ scale: .9, duration: .1, ease: M.easeOut }, { scale: 1, duration: .2, ease: M.easeIn }] }, L - .1)
      .fromTo(q('.wf-r1'), { scale: .6, opacity: .9 }, { scale: 1.8, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, L)
      .fromTo(q('.wf-r2'), { scale: .6, opacity: .9 }, { scale: 1.8, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, L + .2)
      .to(q('.wf-cur'), { x: 18, y: 22, opacity: 0, duration: .4, ease: M.easeOut }, L + .25)
      .to(q('.wf-p1'), { yPercent: -130, opacity: 0, duration: .3, ease: M.easeOut }, L)
      .fromTo(q('.wf-p2'), { yPercent: 130, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: M.easeIn }, L + .12)
      .fromTo(q('.wf-chip'), { opacity: .4 }, { opacity: 1, duration: .3, ease: M.easeIn }, L)
      .fromTo(q('.wf-chip i'), { backgroundColor: T('--muted'), boxShadow: '0 0 0 rgba(0,0,0,0)' }, { backgroundColor: T('--success'), boxShadow: `0 0 8px ${T('--success')}`, duration: .3, ease: M.easeIn }, L)
      .fromTo(qa('.wf-wave'), { scale: .2, opacity: 0 }, { keyframes: [{ opacity: 1, duration: .08, ease: 'none' }, { opacity: 0, duration: .9, ease: M.easeIn }], scale: 5.5, duration: .98, stagger: .14, immediateRender: false }, L - .02)
      .fromTo(q('.wf-flash'), { scale: .4, opacity: 0 }, { keyframes: [{ opacity: .85, scale: 1.4, duration: .15, ease: M.easeIn }, { opacity: 0, scale: 2.2, duration: .7, ease: M.easeOut }], immediateRender: false }, L - .02)
      .fromTo(q('.wf-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, L + .2)
      .to(q('.wf-push'), { opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => { gsap.set(q('.wf-push'), { scale: 1 + .03 * Math.min(1, s / D) * e }); gsap.set(phone, { y: Math.sin(s * 1.7) * 1.2 * e }); }, { M });
  },
}));

// Barres → pourcentage : des capsules poussent depuis le centre, s'écartent, puis seules les premières restent allumées ; le chiffre monte jusqu'au pourcentage.
// Entrée : les barres poussent du centre vers les bords (0,06 s d'écart, M.easeIn). Vie : les barres au-delà du pourcentage s'éteignent (0,5 s) pendant que le chiffre monte
// de 0 à « valeur » (1,2 s au plus, M.easeIn) ; une vague de lumière parcourt les barres allumées (période 2,4 s). Sortie : le tout s'efface (0,35 s, M.easeOut).
MotionLib.register('barres-pourcentage', ({ span, vie, esc }) => ({
  cat: 'Données', name: 'Barres → pourcentage', duree: 4,
  use: 'Une statistique, une part de marché, un taux (« 7 sur 10 »)',
  desc: 'Rangée de « barres » capsules (34 cqmax au plus de haut, 52 cqmax de large, 84 % du cadre) qui poussent du centre (0,06 s d\'écart, M.easeIn) ; celles au-delà de « valeur » % s\'éteignent à 15 % ; chiffre de 16 cqmax (≥ --titre-min, chiffres tabulaires) qui monte de 0 à « valeur » ; libellé de 3,4 cqmax (≥ --texte-min) ; vague de lumière sur les barres allumées (2,4 s) ; sortie 0,35 s (M.easeOut).',
  params: { valeur: 70, unite: '%', barres: 10, libelle: 'des vues se font sur mobile' },
  html: p => `<div class="ui"><div class="dn-col bp-col2"><div class="dn-bars">${'<i></i>'.repeat(Math.max(2, Math.min(40, Math.round(+p.barres) || 10)))}</div>
    <div class="dn-val"><b class="ui-ti ui-num dn-n">0</b><span class="dn-u tx-a"> ${esc(p.unite)}</span></div><div class="dn-lab">${esc(p.libelle)}</div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), bars = [...r.querySelectorAll('.dn-bars i')], n = bars.length, num = q('.dn-n'), V = Math.max(0, Math.min(100, +p.valeur || 0));
    const lit = Math.round(n * V / 100), dOut = Math.min(.35, D / 6), dIn = Math.min(.6, D / 5), t1 = dIn + n * .06 * .5, o = { v: 0 };
    tl.fromTo(bars, { scaleY: 0, transformOrigin: '50% 50%' }, { scaleY: 1, duration: dIn, ease: M.easeIn, stagger: { each: .06, from: 'center' } }, 0)
      .to(bars.slice(lit), { opacity: .15, duration: .5, ease: M.easeOut }, t1)
      .fromTo(q('.dn-val'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: M.dur, ease: M.easeIn }, t1)
      .fromTo(q('.dn-lab'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: M.dur, ease: M.easeIn }, t1 + .15)
      .fromTo(o, { v: 0 }, { v: V, duration: Math.min(1.2, D * .3), ease: M.easeIn, onUpdate: () => { num.textContent = Math.round(o.v); } }, t1)
      .to(q('.dn-col'), { opacity: 0, y: -4, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => bars.forEach((b, i) => { if (i < lit) b.style.filter = `brightness(${(1 + .4 * Math.max(0, Math.sin(s * 2.6 - i * .5)) * e).toFixed(3)})`; }), { M });
  },
}));

// Carte de progression : une carte de verre où un nombre monte pendant que la piste se remplit d'un dégradé lumineux à tête brillante ; la phrase sort du flou sous la carte.
// Entrée : la carte monte de 6 px et se redresse (échelle 0,92 → 1, flou 10 → 0 px, M.dur × 1,2, M.easeIn). Vie : le nombre monte de 1 à « nombre » et la piste se remplit
// en 1,6 s au plus (M.easeIn), tête qui pulse (période 1,2 s), reflet qui traverse, push-in 1 → 1,03. Sortie : la carte bascule en perspective (rotateX 40°, 0,45 s, M.easeOut).
MotionLib.register('carte-progression', ({ span, vie, fr, esc }) => ({
  cat: 'Données', name: 'Carte de progression', duree: 4,
  use: 'Une durée, un parcours en étapes, un nombre qui se remplit (jours, modules, minutes d\'export)',
  desc: 'Carte de verre (52 cqmax, 88 % du cadre) : libellé (≥ --texte-min), nombre de 14 cqmax (≥ --titre-min, chiffres tabulaires, lueur d\'accent) qui monte de 1 à « nombre » en 1,6 s au plus (M.easeIn) pendant que la piste se remplit d\'un dégradé à tête brillante (pulsation 1,2 s) ; repères début / fin sous la piste ; phrase de 6,4 cqmax qui sort du flou ; reflet 1 s ; sortie rotateX 40° + flou (0,45 s, M.easeOut).',
  params: { label: 'Export', nombre: 12, unite: 'minutes', debut: 'Début', fin: 'Livraison', phrase: 'pour *tout livrer*.' },
  html: p => `<div class="ui"><div class="cg-col"><div class="cg-persp"><div class="cg-fl"><div class="ui-g cg-card">
    <div class="cg-l">${esc(p.label)}</div>
    <div class="cg-n"><b class="ui-num cg-v fr-a">1</b><span class="ui-ti cg-u">${esc(p.unite)}</span></div>
    <div class="cg-track"><i class="ui-on cg-fill"></i><i class="cg-head"></i></div>
    <div class="cg-lr"><span>${esc(p.debut)}</span><span>${esc(p.fin)}</span></div><i class="ui-sheen cg-sh"></i></div></div></div>
    <div class="tx-t cg-p" style="--fs:6.4cqmax;--fw:10cqw">${fr.rich(p.phrase, 'tx-a')}</div></div></div>`,
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), card = q('.cg-card'), v = q('.cg-v'), fill = q('.cg-fill'), head = q('.cg-head'), N = Math.max(2, Math.round(+p.nombre) || 12), o = { k: 0 };
    const dIn = Math.min(M.dur * 1.2, D / 4), dOut = Math.min(.45, D / 6), tf = Math.min(1.6, D * .4);
    v.textContent = '1';
    tl.fromTo(card, { opacity: 0, y: 6, scale: .92, filter: 'blur(10px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(o, { k: 0 }, { k: 1, duration: tf, ease: M.easeIn, onUpdate: () => { v.textContent = Math.max(1, Math.round(o.k * N)); fill.style.transform = `scaleX(${o.k})`; head.style.left = (o.k * 100) + '%'; } }, dIn * .5)
      .fromTo(q('.cg-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, dIn * .5 + tf * .6)
      .fromTo(q('.cg-p'), { opacity: 0, y: 8, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, dIn * .5 + tf * .5)
      .to(card, { rotationX: 40, y: -6, scale: .9, opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut)
      .to(q('.cg-p'), { opacity: 0, filter: 'blur(10px)', duration: dOut * .8, ease: M.easeOut }, D - dOut);
    fill.style.transform = 'scaleX(0)';
    vie(tl, D, (s, e) => { gsap.set(q('.cg-fl'), { scale: 1 + .03 * Math.min(1, s / D) * e }); head.style.opacity = (.8 + .2 * Math.sin(s * 5.2)).toFixed(3); }, { M });
  },
}));

// Chemin d'étapes : un trait lumineux se dessine en chemin sinueux à travers le cadre, suivi d'un point brillant ; à chaque étape un repère (pictogramme, coche, légende) se pose ; un compteur monte.
// Entrée : titre (M.dur, M.easeIn) et dézoom 1,08 → 1 (1,2 s). Vie : le trait avance de « depart » à « arrivee » s à vitesse presque constante (60 % linéaire + 40 % M.easeIn),
// chaque repère se pose en passant (0,4 s, back.out(2.2)) avec sa coche 0,25 s plus tard. Mise en page : chemin horizontal en 16:9, vertical en 9:16. Sortie : fondu + flou (0,35 s, M.easeOut).
MotionLib.register('chemin-etapes', ({ span, vie, fr, esc, icon }) => ({
  cat: 'Données', name: 'Chemin d\'étapes', duree: 5.5,
  use: 'Un parcours de l\'idée au lancement, une feuille de route, un fil rouge',
  desc: 'Trait de lumière en dégradé (3,4 px, lueur) qui trace un chemin sinueux (horizontal en 16:9, vertical en 9:16) de « depart » à « arrivee » s ; point brillant en tête ; 4 repères de 7 u (pictogramme, coche verte, légende ≥ --texte-min) qui se posent au passage (0,4 s, back.out(2.2)) ; titre de 6 cqmax (≥ --titre-min) en haut ; compteur qui monte de 0 à « valeur » ; dézoom 1,08 → 1 ; sortie 0,35 s (M.easeOut).',
  params: { titre: 'Un seul *fil rouge*', etapes: 'Idée,Maquette,Appli,Lancement', valeur: 48, unite: 'jours', depart: .7, arrivee: 4.2 },
  signature: { ease: 'back.out(2.2)', raison: 'Chaque repère se plante sur le chemin avec un petit rebond, comme une épingle posée sur une carte.' },
  html(p) {
    fr.defs();
    const E = String(p.etapes).split(',').map(s => s.trim()).filter(Boolean).slice(0, 6), IC = ['lightbulb', 'palette', 'smartphone', 'rocket', 'sparkles', 'check'];
    const mk = `${E.map((e, i) => `<div class="ce-m"><span class="ui-g ce-bub">${icon(i === E.length - 1 ? 'rocket' : IC[i % IC.length])}<i class="ce-ok">${icon('check')}</i></span><span class="ce-lab">${esc(e)}</span></div>`).join('')}`;
    const box = (cls, d, vb) => `<div class="ce-box ${cls}"><svg viewBox="${vb}" preserveAspectRatio="none"><path class="ce-gh" d="${d}"/><path class="fr-trait ce-ch" pathLength="1" d="${d}"/><circle class="ce-pt" r="5"/></svg>${mk}</div>`;
    return `<div class="ui"><div class="ce-fl">${box('ce-land', 'M46 222 C88 222 100 164 156 164 C218 164 204 208 266 208 C328 208 318 124 372 106 C404 95 416 78 428 74', '0 0 480 270')}
      ${box('ce-port', 'M50 440 C50 388 200 398 200 340 C200 284 66 294 66 236 C66 180 206 190 206 134 C206 104 196 96 190 92', '0 0 270 480')}
      <div class="tx-t ce-t" style="--fs:6cqmax;--fw:10cqw">${fr.rich(p.titre, 'tx-a')}</div>
      <div class="ce-v"><b class="ui-num ce-n tx-a">0</b> <span>${esc(p.unite)}</span></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), por = r.clientWidth < r.clientHeight, keep = r.querySelector(por ? '.ce-port' : '.ce-land'), drop = r.querySelector(por ? '.ce-land' : '.ce-port');
    drop.remove();
    const D = span(r, tl, 5.5), ch = keep.querySelector('.ce-ch'), pt = keep.querySelector('.ce-pt'), ms = [...keep.querySelectorAll('.ce-m')], n = ms.length, L = ch.getTotalLength(), vb = keep.querySelector('svg').viewBox.baseVal;
    const dOut = Math.min(.35, D / 8), a = Math.min(+p.depart || .7, D * .2), b = Math.max(a + 1, Math.min(+p.arrivee || D * .75, D - dOut - .3)), N = +p.valeur || 0, num = q('.ce-n'), eIn = gsap.parseEase(M.easeIn), o = { k: 0 };
    const stops = ms.map((_, i) => n === 4 ? [0, .33, .58, 1][i] : i / Math.max(1, n - 1));
    // Repères posés sur le chemin (en % du cadre), au bon endroit quel que soit le format
    ms.forEach((m, i) => { const pp = ch.getPointAtLength(L * (stops[i] || 0)); m.style.left = (pp.x / vb.width * 100) + '%'; m.style.top = (pp.y / vb.height * 100) + '%'; });
    ch.style.strokeDasharray = '1 2'; ch.style.strokeDashoffset = 1;
    gsap.set(pt, { opacity: 0 });
    const draw = k => { ch.style.strokeDashoffset = 1 - k; const pp = ch.getPointAtLength(L * k); pt.setAttribute('cx', pp.x); pt.setAttribute('cy', pp.y); num.textContent = Math.round(k * N); };
    draw(0);
    tl.fromTo(q('.ce-t'), { opacity: 0, y: 8, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: M.dur, ease: M.easeIn }, 0)
      .fromTo(q('.ce-fl'), { scale: 1.08 }, { scale: 1, duration: 1.2, ease: M.easeIn }, 0)
      .fromTo(pt, { opacity: 0 }, { opacity: 1, duration: .15, ease: 'none' }, a)
      .fromTo(o, { k: 0 }, { k: 1, duration: b - a, ease: 'none', onUpdate: () => draw(.6 * o.k + .4 * eIn(o.k)) }, a)
      .to(pt, { opacity: 0, duration: .3, ease: M.easeOut }, b + .1)
      .fromTo(q('.ce-v'), { opacity: 0, x: 8 }, { opacity: 1, x: 0, duration: M.dur, ease: M.easeIn }, a);
    ms.forEach((m, i) => {
      const t = a + (b - a) * ((stops[i] || 0)) * .85;
      tl.fromTo(m.querySelector('.ce-bub'), { scale: 0, opacity: 0, transformOrigin: '50% 100%' }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2.2)' }, t)
        .fromTo(m.querySelector('.ce-ok'), { scale: 0 }, { scale: 1, duration: .3, ease: 'back.out(2.2)' }, t + .25)
        .fromTo(m.querySelector('.ce-lab'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .3, ease: M.easeIn }, t + .1);
    });
    tl.to(q('.ce-fl'), { opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => pt.setAttribute('r', (5 + Math.sin(s * 6) * .8 * e).toFixed(2)), { M });
  },
}));

// Compteur de cases : un chiffre géant monte pendant que le trait coche une rangée de cases une à une ; à la fin la rangée se prolonge en flèche lumineuse qui file à droite.
// Entrée : le chiffre sort du flou (échelle 0,7 → 1, flou 10 → 0 px, M.dur × 1,2, M.easeIn), cases qui poussent (0,02 s d'écart). Vie : le chiffre monte de 1 à « nombre » en 1,3 s au plus
// (M.easeIn), une coche se trace par case (0,12 s) ; à « fin » s la flèche se dessine (0,5 s) et part vers la droite. Sortie : fondu + glissement de 12 px vers la gauche (0,3 s, M.easeOut).
MotionLib.register('compteur-de-cases', ({ span, vie, fr, esc }) => ({
  cat: 'Données', name: 'Compteur de cases', duree: 4,
  use: 'Une durée ou un nombre d\'étapes (jours, épisodes, modules) qui se remplit',
  desc: 'Chiffre de 24 cqmax (≥ --titre-min, chiffres tabulaires, dégradé lumineux) qui monte de 1 à « nombre » en 1,3 s au plus (M.easeIn) ; rangée de « nombre » cases (86 % du cadre, jusqu\'à 30) cochées une à une par un trait (0,12 s) ; à « fin » s la flèche se dessine (0,5 s) ; libellé 7 cqmax et sous-titre 4,6 cqmax (≥ --texte-min) ; côte à côte en 16:9, empilés en 9:16 ; sortie 0,3 s (M.easeOut).',
  params: { nombre: 13, libelle: 'jours', sous: 'pour *tout livrer*.', fin: 2.4 },
  html(p) {
    const n = Math.max(1, Math.min(30, Math.round(+p.nombre) || 13));
    return `<div class="ui"><div class="cc-col"><i class="ui-halo cc-halo"></i>
      <div class="cc-top"><b class="ui-num cc-n fr-a">1</b><div class="cc-txt"><div class="ui-ti cc-l">${esc(p.libelle)}</div><div class="cc-s">${fr.rich(p.sous, 'tx-a')}</div></div></div>
      <div class="cc-row">${Array.from({ length: n }, () => '<i class="cc-c"><svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5 L10 17.5 L19.5 7"/></svg></i>').join('')}</div><i class="ui-on cc-arrow"></i></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 4), cells = [...r.querySelectorAll('.cc-c')], ticks = [...r.querySelectorAll('.cc-c path')], n = cells.length, num = q('.cc-n'), o = { v: 0 };
    const dIn = Math.min(M.dur * 1.2, D / 4), dOut = Math.min(.3, D / 8), tc = Math.min(1.3, D * .35), fin = Math.max(tc + .3, Math.min(+p.fin || 2.4, D - dOut - .7)), per = Math.max(.02, Math.min(.12, tc / n));
    ticks.forEach(t => { t.style.strokeDasharray = '1 2'; t.style.strokeDashoffset = 1; }); num.textContent = '1';
    tl.fromTo(cells, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: .3, ease: M.easeIn, stagger: .02 }, 0)
      .fromTo(num, { scale: .7, opacity: 0, filter: 'blur(10px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, .1)
      .fromTo(o, { v: 0 }, { v: n, duration: tc, ease: M.easeIn, onUpdate: () => { num.textContent = Math.max(1, Math.round(o.v * (+p.nombre || n) / n)); } }, .15)
      .fromTo(ticks, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: per, ease: 'none', stagger: tc / n }, .2)
      .fromTo([q('.cc-l'), q('.cc-s')], { opacity: 0, x: -10, filter: 'blur(6px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: M.dur, ease: M.easeIn, stagger: .15 }, .3)
      .fromTo(q('.cc-arrow'), { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .5, ease: M.easeIn }, fin)
      .to(q('.cc-arrow'), { x: 40, opacity: 0, duration: .4, ease: M.easeOut }, fin + .7)
      .to(q('.cc-col'), { x: -12, opacity: 0, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.cc-halo'), { opacity: .7 + .3 * Math.sin(s * 2) * e, scale: 1 + .03 * Math.min(1, s / D) }), { M });
  },
}));

// Compteur de solde : chaque clic sur une pastille ajoute un montant qui s'envole pendant que le solde monte ; le dernier bouton (Max) lance une longue montée, puis un badge vert résume le gain.
// Entrée : la carte monte de 10 px en sortant du flou (M.dur, M.easeIn). Vie : à chaque clic la pastille s'enfonce (×0,9, 0,14 s, back.out(2)), le montant s'envole de 36 px (0,6 s), le solde monte
// (0,6 s, M.easeIn) et la courbe s'allonge ; « Max » : montée de 1,3 s, badge de gain qui pousse (back.out(2)). Sortie : la carte s'efface (0,35 s, M.easeOut).
MotionLib.register('compteur-de-solde', ({ span, vie, esc }) => ({
  cat: 'Données', name: 'Compteur de solde', duree: 6,
  use: 'Des gains, des revenus, une cagnotte qui se remplit',
  desc: 'Carte de verre (50 cqmax, 88 % du cadre) : libellé (≥ --texte-min), solde de 9,4 cqmax (≥ --titre-min, chiffres tabulaires, séparateur français) qui monte à chaque clic (0,6 s, M.easeIn) puis jusqu\'à « montant » (1,3 s) ; courbe en dégradé qui s\'allonge avec le solde ; pastilles d\'ajout enfoncées ×0,9 (0,14 s) avec montant qui s\'envole de 36 px (0,6 s) ; badge de gain vert qui pousse (back.out(2)) ; sortie 0,35 s (M.easeOut).',
  params: { libelle: 'Revenus du mois', montant: 12480, devise: '€', ajouts: '500,1200', max: 'Max' },
  signature: { ease: 'back.out(2)', raison: 'Les pastilles et le badge réagissent comme des boutons à ressort : enfoncés puis rendus avec un petit rebond.' },
  html(p) {
    const A = String(p.ajouts).split(',').map(s => s.trim()).filter(Boolean), M0 = +p.montant || 0, nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    let c = 0; const V = [0, ...A.map(a => (c += +a || 0)), M0], W = 100, H = 24, pts = V.map((v, i) => [i / (V.length - 1) * W, H - 2 - (M0 ? v / M0 : 0) * (H - 6)]);
    const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
    return `<div class="ui"><div class="so-fl"><div class="ui-g so-card">
      <div class="so-l">${esc(p.libelle)}</div><b class="ui-ti ui-num so-num">0 ${esc(p.devise)}</b>
      <svg class="so-spark" viewBox="0 0 100 24"><path class="so-line" pathLength="1" d="${d}"/></svg>
      <div class="so-adds">${A.map(a => `<span class="so-b">+${esc(a)}</span><i class="so-fly">+${esc(a)}</i>`).join('')}<span class="so-b mx">${esc(p.max)}</span><span class="so-gain">+${nf(M0)} ${esc(p.devise)}</span></div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 6), num = q('.so-num'), line = q('.so-line'), btns = [...r.querySelectorAll('.so-b')], flies = [...r.querySelectorAll('.so-fly')], o = { v: 0 }, M0 = +p.montant || 0;
    const A = String(p.ajouts).split(',').map(s => s.trim()).filter(Boolean).map(a => +a || 0), dIn = Math.min(M.dur, D / 6), dOut = Math.min(.35, D / 8);
    const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.devise;
    let c = 0; const V = [0, ...A.map(a => (c += a)), M0];
    // Longueur normalisée de la courbe à chaque point (la polyligne a la même géométrie que dans html)
    const W = 100, H = 24, pts = V.map((v, i) => [i / (V.length - 1) * W, H - 2 - (M0 ? v / M0 : 0) * (H - 6)]);
    const seg = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0), cum = seg.reduce((acc, s) => (acc.push((acc[acc.length - 1] || 0) + s / tot), acc), []);
    line.style.strokeDasharray = '1 2'; line.style.strokeDashoffset = 1; num.textContent = nf(0);
    const set = () => { num.textContent = nf(o.v); };
    tl.fromTo(q('.so-card'), { opacity: 0, y: 10, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0);
    let t = dIn + .3;
    A.forEach((a, i) => {
      tl.fromTo(btns[i], { scale: 1 }, { keyframes: [{ scale: .9, duration: .07, ease: M.easeOut }, { scale: 1, duration: .25, ease: 'back.out(2)' }] }, t)
        .fromTo(flies[i], { y: 0, opacity: 1 }, { y: -36, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, t)
        .fromTo(o, { v: V[i] }, { v: V[i + 1], duration: .6, ease: M.easeIn, onUpdate: set, immediateRender: false }, t)
        .fromTo(line, { strokeDashoffset: 1 - (cum[i - 1] || 0) }, { strokeDashoffset: 1 - cum[i], duration: .6, ease: M.easeIn, immediateRender: !i }, t);
      t += .9;
    });
    const mx = btns[btns.length - 1], dMax = Math.min(1.3, D - dOut - t - .8);
    tl.fromTo(mx, { scale: 1 }, { keyframes: [{ scale: .9, duration: .07, ease: M.easeOut }, { scale: 1, duration: .25, ease: 'back.out(2)' }] }, t)
      .fromTo(o, { v: V[V.length - 2] }, { v: M0, duration: dMax, ease: M.easeIn, onUpdate: set, immediateRender: false }, t + .05)
      .fromTo(line, { strokeDashoffset: 1 - (cum[cum.length - 2] || 0) }, { strokeDashoffset: 0, duration: dMax, ease: M.easeIn, immediateRender: false }, t + .05)
      .fromTo(q('.so-gain'), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)' }, t + dMax * .7)
      .to(q('.so-card'), { opacity: 0, y: -6, filter: 'blur(6px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.so-fl'), { scale: 1 + .02 * Math.min(1, s / D) * e }), { M });
  },
}));

// Courbe à paliers : une courbe de croissance se trace avec une pointe brillante ; mot d'état, couleur et valeur changent à chaque palier (gris, jaune, vert, accent).
// Entrée : l'en-tête et la grille sortent du flou (M.dur, M.easeIn). Vie : la courbe se trace en 3 s au plus (65 % linéaire + 35 % M.easeIn), l'aire se révèle avec elle, la valeur monte
// de 0 à « max » (courbe en x^1,8), les repères de palier s'allument au passage ; pointe qui pulse (période 1 s). Sortie : fondu + descente de 4 px (0,35 s, M.easeOut).
MotionLib.register('courbe-a-paliers', ({ span, vie, esc }) => {
  let seq = 0;
  return {
    cat: 'Données', name: 'Courbe à paliers', duree: 5,
    use: 'Croissance, viralité, progression d\'une chaîne, de vues, de revenus',
    desc: 'Courbe de 300 × 150 (68 cqmax, 88 % du cadre) tracée en 3 s au plus (65 % linéaire, 35 % M.easeIn) avec aire dégradée et pointe qui pulse (1 s) ; mot d\'état (4,4 cqmax) et valeur de 8 cqmax (≥ --titre-min, séparateur français) qui changent de palier : gris, jaune, vert, accent ; repères verticaux pointillés et noms de palier (≥ --texte-min) qui s\'allument au passage ; entrée flou 8 px (M.dur) ; sortie 0,35 s (M.easeOut).',
    params: { max: 1200, unite: 'k', paliers: 'Stable,Ça monte,Ça marche,Viral' },
    html(p) {
      const id = 'cb' + (++seq), N = String(p.paliers).split(',').map(s => s.trim()).filter(Boolean);
      return `<div class="ui"><div class="cb-fl"><div class="cb-h"><span class="ui-ti cb-st">${esc(N[0] || '')}</span><b class="ui-ti ui-num cb-val">0</b></div>
        <div class="cb-box"><svg viewBox="0 0 300 150"><defs><clipPath id="${id}"><rect class="cb-clip" x="0" y="0" width="0" height="150"/></clipPath>
          <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
          <g class="cb-grid">${[30, 70, 110].map(y => `<path d="M0 ${y} H300"/>`).join('')}<path class="cb-ax" d="M0 140 H300"/></g>
          <g class="cb-mk">${N.slice(1).map(() => '<path d="M0 0 V140"/>').join('')}</g>
          <path class="cb-area" clip-path="url(#${id})" fill="url(#${id}g)" d="M10 120 C70 115 90 80 140 75 S220 30 290 12 L290 140 L10 140 Z"/>
          <path class="cb-line" pathLength="1" d="M10 120 C70 115 90 80 140 75 S220 30 290 12"/><circle class="cb-tip" r="5.5"/></svg></div>
        <div class="cb-names" style="--n:${N.length}">${N.map(n => `<span>${esc(n)}</span>`).join('')}</div></div></div>`;
    },
    build(r, tl, T, p, M) {
      const q = s => r.querySelector(s), D = span(r, tl, 5), line = q('.cb-line'), tip = q('.cb-tip'), clip = q('.cb-clip'), st = q('.cb-st'), val = q('.cb-val'), mk = [...r.querySelectorAll('.cb-mk path')], names = [...r.querySelectorAll('.cb-names span')];
      const N = String(p.paliers).split(',').map(s => s.trim()).filter(Boolean), n = Math.max(1, N.length), L = line.getTotalLength(), eIn = gsap.parseEase(M.easeIn), o = { k: 0 };
      const COL = ['var(--muted)', 'var(--warning)', 'var(--success)', 'var(--accent-light)'], col = i => COL[n > 1 ? Math.round(i * 3 / (n - 1)) : 0];
      const dIn = Math.min(M.dur, D / 5), dOut = Math.min(.35, D / 8), tc = Math.min(3, D * .6), t0 = dIn * .8, MAX = +p.max || 0;
      const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.unite;
      mk.forEach((m, i) => { const pp = line.getPointAtLength(L * (i + 1) / n); m.setAttribute('transform', `translate(${pp.x.toFixed(1)} 0)`); });
      names.forEach((e, i) => { e.style.left = ((i + .5) / n * 100) + '%'; });
      line.style.strokeDasharray = '1 2'; line.style.strokeDashoffset = 1;
      const draw = k => {
        const s = Math.min(n - 1, Math.floor(k * n)), c = col(s), pp = line.getPointAtLength(L * k);
        line.style.strokeDashoffset = 1 - k; clip.setAttribute('width', pp.x.toFixed(1));
        tip.setAttribute('cx', pp.x.toFixed(1)); tip.setAttribute('cy', pp.y.toFixed(1));
        st.textContent = N[s] || ''; val.textContent = nf(MAX * Math.pow(k, 1.8));
        [st, val, q('.cb-box svg')].forEach(e => { e.style.color = c; });
        mk.forEach((m, i) => m.classList.toggle('on', k >= (i + 1) / n)); names.forEach((e, i) => e.classList.toggle('on', i <= s));
      };
      draw(0);
      tl.fromTo(q('.cb-fl'), { opacity: 0, y: 6, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
        .fromTo(o, { k: 0 }, { k: 1, duration: tc, ease: 'none', onUpdate: () => draw(Math.max(.0005, .65 * o.k + .35 * eIn(o.k))) }, t0)
        .to(q('.cb-fl'), { opacity: 0, y: 4, duration: dOut, ease: M.easeOut }, D - dOut);
      vie(tl, D, (s, e) => tip.style.filter = `drop-shadow(0 0 ${(4 + 3 * Math.sin(s * 6.28) * e).toFixed(2)}px currentColor)`, { M });
    },
  };
});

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

// Coûts qui tournent : des lignes d'abonnements arrivent, chacune avec une jauge et un montant qui monte en continu ; un total en bas additionne le tout.
// Entrée : les lignes montent de 8 px en sortant du flou (M.dur, M.easeIn, 0,2 s d'écart). Vie : chaque montant monte de 0 à sa valeur en 2,2 s au plus (60 % linéaire + 40 % M.easeIn), sa jauge
// s'allonge à la même cadence (longueur ∝ montant), le total suit la somme ; léger souffle de la jauge (±1 %). Sortie : tout s'efface (0,35 s, M.easeOut).
MotionLib.register('couts-qui-tournent', ({ span, vie, esc }) => ({
  cat: 'Données', name: 'Coûts qui tournent', duree: 5,
  use: 'Comparer des abonnements, un budget, ce que coûte chaque outil',
  desc: 'Lignes de 56 cqmax (88 % du cadre) : nom (≥ --texte-min), montant à chiffres tabulaires et séparateur français qui monte de 0 à sa valeur en 2,2 s au plus (60 % linéaire, 40 % M.easeIn), jauge d\'accent proportionnelle au plus grand montant ; ligne de total en verre qui additionne ; entrée 8 px + flou (M.dur, 0,2 s d\'écart) ; sortie 0,35 s (M.easeOut).',
  params: { noms: 'Montage,Musique,Stockage', montants: '348,192,240', devise: '€', suffixe: '/an', total: 'Total' },
  html(p) {
    const N = String(p.noms).split(',').map(s => s.trim()), A = String(p.montants).split(',').map(s => +s || 0);
    return `<div class="ui"><div class="co-fl"><div class="co-rows">${N.map(n => `<div class="co-row"><div class="co-top"><span class="co-n">${esc(n)}</span><span class="ui-ti ui-num co-tag">0</span></div><div class="co-bar"><i class="ui-on"></i></div></div>`).join('')}</div>
      <div class="ui-g co-total"><span class="co-n">${esc(p.total)}</span><b class="ui-ti ui-num co-tot">0</b></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 5), rows = [...r.querySelectorAll('.co-row')], tags = [...r.querySelectorAll('.co-tag')], bars = [...r.querySelectorAll('.co-bar i')];
    const A = String(p.montants).split(',').map(s => +s || 0), mx = Math.max(1, ...A), sum = A.reduce((a, b) => a + b, 0), eIn = gsap.parseEase(M.easeIn);
    const dIn = Math.min(M.dur, D / 5), dOut = Math.min(.35, D / 8), dc = Math.min(2.2, D * .5), t0 = dIn * .6, o = { k: 0 };
    const nf = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.devise + p.suffixe;
    const draw = (k, i) => { const m = .6 * k + .4 * eIn(k); tags[i].textContent = nf(A[i] * m); bars[i].style.transform = `scaleX(${(A[i] / mx * m).toFixed(4)})`; };
    rows.forEach((_, i) => draw(0, i)); q('.co-tot').textContent = nf(0);
    tl.fromTo(rows, { opacity: 0, y: 8, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn, stagger: .2 }, 0)
      .fromTo(q('.co-total'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: dIn, ease: M.easeIn }, rows.length * .2)
      .fromTo(o, { k: 0 }, { k: 1, duration: dc, ease: 'none', onUpdate: () => { rows.forEach((_, i) => draw(o.k, i)); q('.co-tot').textContent = nf(sum * (.6 * o.k + .4 * eIn(o.k))); } }, t0)
      .to(q('.co-fl'), { opacity: 0, y: -4, duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => { gsap.set(q('.co-fl'), { scale: 1 + .02 * Math.min(1, s / D) * e }); }, { M });
  },
}));

// Ticket avec levier : une carte de réglage où le curseur attrape une poignée, la fait glisser de ×1 à ×10 pendant que le montant monte, puis clique sur « Lancer ».
// Entrée : la carte sort du flou (échelle 1,08 → 1, flou 14 → 0 px, M.dur × 1,3, M.easeIn). Vie : glissement de ×1 à « levier » en 1,5 s (60 % linéaire + 40 % M.easeIn), montant et étiquette pilotés
// par la même progression, repères ×1 / ×5 / ×10 qui s'allument ; le curseur rejoint le bouton (0,5 s, M.easeIn), clic (bouton ×0,92, 0,14 s), onde, libellé → « Lancé ». Sortie : la carte grossit ×1,15 en s'effaçant (0,4 s, M.easeOut).
MotionLib.register('ticket-avec-levier', ({ span, vie, esc, icon, CURSOR }) => ({
  cat: 'Données', name: 'Ticket avec levier', duree: 6,
  use: 'Une démonstration produit avec un curseur de réglage (budget, boost, niveau)',
  desc: 'Carte de verre (46 cqmax, 88 % du cadre) : libellé, étiquette ×N, montant de 11 cqmax (≥ --titre-min) = mise × N, piste à dégradé et repères ×1 / ×5 / ×10 ; poignée tirée par un curseur de 5 u de ×1 à « levier » (1,5 s, 60 % linéaire + 40 % M.easeIn) ; le curseur rejoint le bouton (0,5 s), clic ×0,92 (0,14 s) avec onde ×1,6, libellé qui glisse vers la coche ; entrée flou 14 px (M.dur × 1,3) ; sortie ×1,15 (0,4 s, M.easeOut).',
  params: { libelle: 'Budget pub', mise: 100, levier: 10, devise: '€', bouton: 'Lancer', valide: 'Lancé' },
  html(p) {
    const lv = Math.max(2, Math.round(+p.levier) || 10), mid = Math.round(lv / 2);
    const pos = v => ((v - 1) / (lv - 1) * 100).toFixed(2);
    return `<div class="ui"><div class="tk-persp"><div class="tk-fl"><div class="ui-g tk-card">
      <div class="tk-h"><span class="tk-l">${esc(p.libelle)}</span><span class="ui-ti ui-num tk-lev">×1</span></div>
      <b class="ui-ti ui-num tk-amt">${esc(Math.round(+p.mise || 0))} ${esc(p.devise)}</b>
      <div class="tk-sl"><div class="tk-track"><i class="ui-on tk-fill"></i></div>${[1, mid, lv].map(v => `<i class="tk-tick" data-v="${v}" style="left:${pos(v)}%"></i>`).join('')}<i class="tk-hd"></i></div>
      <div class="tk-tl">${[1, mid, lv].map(v => `<span style="left:${pos(v)}%">×${v}</span>`).join('')}</div>
      <div class="tk-bw"><span class="ui-btn tk-btn"><span class="tk-b1">${esc(p.bouton)}</span><span class="tk-b2">${icon('check')}${esc(p.valide)}</span></span><i class="ui-ring tk-ring"></i></div>
      <div class="tk-cur">${CURSOR}</div><i class="ui-sheen tk-sh"></i></div></div></div></div>`;
  },
  build(r, tl, T, p, M) {
    const q = s => r.querySelector(s), D = span(r, tl, 6), card = q('.tk-card'), sl = q('.tk-sl'), hd = q('.tk-hd'), fill = q('.tk-fill'), amt = q('.tk-amt'), lev = q('.tk-lev'), cur = q('.tk-cur'), btn = q('.tk-btn');
    const LV = Math.max(2, Math.round(+p.levier) || 10), MI = +p.mise || 0, dIn = Math.min(M.dur * 1.3, D / 5), dOut = Math.min(.4, D / 8), eIn = gsap.parseEase(M.easeIn), o = { k: 0 }, o2 = { k: 0 };
    const nf = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + p.devise;
    const a = dIn + .5, tg = Math.min(1.5, D * .28), b = a + tg;
    // Positions (px de la carte) : poignée au repère k, centre du bouton
    const hx = k => sl.offsetLeft + k * sl.offsetWidth, hy = () => sl.offsetTop + sl.offsetHeight / 2, bx = () => btn.offsetLeft + btn.offsetWidth * .62, by = () => btn.offsetTop + btn.offsetHeight * .62;
    const ticks = [...r.querySelectorAll('.tk-tick')], draw = k => {
      const v = 1 + k * (LV - 1);
      hd.style.left = (k * 100) + '%'; fill.style.transform = `scaleX(${k})`; lev.textContent = '×' + Math.round(v); amt.textContent = nf(MI * Math.round(v));
      ticks.forEach(t => t.classList.toggle('on', v >= +t.dataset.v - .001));
    };
    draw(0); gsap.set(cur, { opacity: 0 });
    const place = (x, y) => gsap.set(cur, { x, y });
    tl.fromTo(card, { opacity: 0, scale: 1.08, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, 0)
      .fromTo(cur, { opacity: 0 }, { opacity: 1, duration: .25, ease: M.easeIn }, a - .3)
      .fromTo(o, { k: 0 }, { k: 1, duration: tg, ease: 'none', onUpdate: () => { const k = .6 * o.k + .4 * eIn(o.k); draw(k); place(hx(k), hy()); } }, a)
      .fromTo(hd, { scale: 1 }, { scale: 1.15, duration: .15, ease: M.easeIn }, a - .05).to(hd, { scale: 1, duration: .25, ease: M.easeOut }, b)
      .fromTo(o2, { k: 0 }, { k: 1, duration: .5, ease: M.easeIn, onUpdate: () => place(hx(1) + (bx() - hx(1)) * o2.k, hy() + (by() - hy()) * o2.k - Math.sin(o2.k * Math.PI) * 6) }, b + .15)
      .to(btn, { scale: .92, filter: 'brightness(1.4)', duration: .07, ease: M.easeOut }, b + .75).to(btn, { scale: 1, filter: 'brightness(1)', duration: .3, ease: M.easeIn }, b + .82)
      .to(cur, { scale: .84, duration: .07, ease: M.easeOut }, b + .75).to(cur, { scale: 1, duration: .15, ease: M.easeIn }, b + .82)
      .fromTo(q('.tk-ring'), { scale: .9, opacity: .9 }, { scale: 1.6, opacity: 0, duration: .6, ease: M.easeIn, immediateRender: false }, b + .75)
      .fromTo(q('.tk-b1'), { yPercent: 0, opacity: 1 }, { yPercent: -130, opacity: 0, duration: .3, ease: M.easeOut }, b + .8)
      .fromTo(q('.tk-b2'), { yPercent: 130, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: M.easeIn }, b + .9)
      .fromTo(q('.tk-sh'), { backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: 1, ease: M.easeIn }, b + .8)
      .to(cur, { x: '+=22', y: '+=26', opacity: 0, duration: .45, ease: M.easeOut }, b + 1.2)
      .to(card, { scale: 1.15, opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (s, e) => gsap.set(q('.tk-fl'), { rotationX: Math.sin(s * 1.2) * 3 * e, rotationY: Math.sin(s * .8 + 1) * 4 * e, y: Math.sin(s * 1.6) * 1 * e }), { M });
  },
}));
