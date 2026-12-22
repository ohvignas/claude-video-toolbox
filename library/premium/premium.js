/* Socle premium : gestes de texte, caméra et raccords, déterministes. À charger après GSAP.
   Un plan = <div class="plan" id="p1"><div class="cam" id="c1">vidéo, image ou 3D</div> textes </div>
   Tout le code du film s'écrit avec ces gestes, puis se termine par Premium.fin(durée). */
const Premium = (() => {
  const $ = s => document.querySelector(s), tl = gsap.timeline({ paused: true }), M = q => q + ' .m>span', NS = { immediateRender: true };
  document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute"><filter id="flou" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter></svg>');
  const fb = $('#flou').firstElementChild;
  // Entrées : une par rôle, pour ne pas répéter la même apparition
  const monte = (q, t, o) => tl.fromTo(M(q), { yPercent: 135 }, { yPercent: 0, duration: .62, ease: 'expo.out', stagger: .07, ...NS, ...o }, t);       // titres
  const tombe = (q, t, o) => tl.fromTo(M(q), { yPercent: -150 }, { yPercent: 0, duration: .75, ease: 'expo.out', stagger: .07, ...NS, ...o }, t);      // dates, chiffres
  const glisse = (q, t, o) => tl.fromTo(M(q), { xPercent: -104 }, { xPercent: 0, duration: .6, ease: 'power4.out', stagger: .1, ...NS, ...o }, t);     // étiquettes
  const pose = (q, t, o) => tl.fromTo(q, { scale: 1.35, rotation: -3, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: .5, ease: 'back.out(1.5)', ...NS, ...o }, t); // objets, cartes
  const ouvre = (q, t, o) => tl.fromTo(q, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .7, ease: 'expo.inOut', ...NS, ...o }, t);                    // captures, images
  const trace = (q, t, d = .5) => tl.fromTo(q, { scaleX: 0 }, { scaleX: 1, duration: d, ease: 'power3.inOut', ...NS }, t);
  const sort = (q, t) => tl.to(M(q), { yPercent: -150, duration: .24, ease: 'power3.in', stagger: .03 }, t);
  const voile = (q, t, v = 1, d = .4) => tl.fromTo(q, { opacity: 1 - v }, { opacity: v, duration: d, immediateRender: v > 0 }, t);
  const compte = (q, t, a, b, d = 1.2, f = n => Math.round(n).toLocaleString('fr-FR')) => { const o = { v: a }; $(q).textContent = f(a); tl.to(o, { v: b, duration: d, ease: 'power3.out', onUpdate: () => { $(q).textContent = f(o.v); } }, t); };
  // Image fixe en relief : couches .z, data-z de 0 (fond) à 1 (avant-plan)
  const relief = (q, t, d, dx = -160, z = .16) => document.querySelectorAll(q + ' .z').forEach(e => { const k = +e.dataset.z; tl.fromTo(e, { x: -dx * k / 2, scale: 1.12 }, { x: dx * k / 2, scale: 1.12 + z * (.35 + k), duration: d, ease: 'sine.inOut', ...NS }, t); });
  // Personnage détouré : souffle léger, ancré aux pieds. Pièce rigide (bras, porte, aiguille) : pivote autour de x, y en % de l'image
  const respire = (q, t, d, k = 1) => tl.fromTo(q, { scaleY: 1, rotation: -.25 * k, transformOrigin: '50% 100%' }, { scaleY: 1 + .008 * k, rotation: .25 * k, duration: d / Math.max(2, 2 * Math.round(d / 3.2)), repeat: Math.max(2, 2 * Math.round(d / 3.2)) - 1, yoyo: true, ease: 'sine.inOut', ...NS }, t);
  const articule = (q, t, de, a, x = 50, y = 100, d = .9) => tl.fromTo(q, { rotation: de, transformOrigin: `${x}% ${y}%` }, { rotation: a, transformOrigin: `${x}% ${y}%`, duration: d, ease: 'power3.inOut', ...NS }, t);
  // Raccords du plan a vers le plan b à l'instant t ; le flou suit le sens du geste
  const flou = (t, x, y) => { const o = { v: 0 }, u = () => fb.setAttribute('stdDeviation', `${(x * o.v).toFixed(2)} ${(y * o.v).toFixed(2)}`); tl.to(o, { v: 1, duration: .24, ease: 'power2.in', onUpdate: u }, t - .24).to(o, { v: 0, duration: .3, ease: 'power2.out', onUpdate: u }, t); };
  const coupe = (a, b, t) => { tl.set('#p' + a, { autoAlpha: 0 }, t); tl.set('#p' + b, { autoAlpha: 1 }, t); };
  const passe = (a, b, t) => { tl.set('#c' + a, { filter: 'url(#flou)' }, t - .24); coupe(a, b, t); tl.set('#c' + b, { filter: 'url(#flou)' }, t); tl.set('#c' + b, { filter: 'none' }, t + .3); };
  const file = (a, b, t, sens = 'gauche') => { const h = sens === 'gauche' || sens === 'droite', s = sens === 'gauche' || sens === 'haut' ? -1 : 1, k = h ? 'xPercent' : 'yPercent';
    tl.to('#c' + a, { [k]: 21 * s, scale: 1.45, duration: .24, ease: 'power3.in' }, t - .24); flou(t, h ? 64 : 0, h ? 0 : 44); passe(a, b, t);
    tl.fromTo('#c' + b, { [k]: -21 * s, scale: 1.45 }, { [k]: 0, scale: 1, duration: .6, ease: 'expo.out', immediateRender: false }, t); };
  const plonge = (a, b, t, x = 50, y = 50) => { tl.to('#c' + a, { scale: 3.4, duration: .56, ease: 'power4.in', transformOrigin: `${x}% ${y}%` }, t - .56); flou(t, 14, 14); passe(a, b, t); // dans un objet du plan a, x et y en %
    tl.fromTo('#c' + b, { scale: 1.5 }, { scale: 1, duration: .7, ease: 'expo.out', immediateRender: false }, t); };
  const recule = (a, b, t) => { tl.to('#c' + a, { scale: 1.6, duration: .24, ease: 'power3.in' }, t - .24); flou(t, 12, 12); passe(a, b, t);
    tl.fromTo('#c' + b, { scale: 2.1 }, { scale: 1, duration: .8, ease: 'expo.out', immediateRender: false }, t); };
  const volet = (a, b, t, d = .5) => { tl.set('#p' + b, { autoAlpha: 1, zIndex: 2 }, t); tl.fromTo('#p' + b, { clipPath: 'polygon(0% 0%,0% 0%,-20% 100%,-20% 100%)' }, { clipPath: 'polygon(0% 0%,120% 0%,100% 100%,-20% 100%)', duration: d, ease: 'expo.inOut', immediateRender: false }, t); tl.set('#p' + a, { autoAlpha: 0 }, t + d); tl.set('#p' + b, { clipPath: 'none', zIndex: 'auto' }, t + d); };
  const fin = (duree, noir = .3) => { document.querySelectorAll('.plan').forEach((p, i) => i && gsap.set(p, { autoAlpha: 0 }));
    if (noir && $('#noir')) tl.to('#noir', { opacity: 1, duration: noir, ease: 'power2.in' }, duree - noir);
    const g = { i: 0 }, gr = $('#grain'); if (gr) tl.to(g, { i: duree * 15, duration: duree, ease: 'none', onUpdate() { const n = Math.floor(g.i); gr.style.transform = `translate(${(n * 197) % 512}px,${(n * 311) % 512}px)`; } }, 0);
    (window.__timelines ||= {}).main = tl; document.fonts.ready.then(() => { window.__pret = true; }); return tl; };
  return { tl, monte, tombe, glisse, pose, ouvre, trace, sort, voile, compte, relief, respire, articule, coupe, file, plonge, recule, volet, fin };
})();
