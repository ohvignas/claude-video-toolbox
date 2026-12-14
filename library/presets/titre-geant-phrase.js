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
