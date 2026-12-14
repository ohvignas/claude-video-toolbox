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
    desc: 'Phrase de 34 px (réf. 480×270, ≥ --titre-min) dont la fin est un rouleau de mots masqué en haut et en bas ; défilement power3.inOut (≤ 38 % du clip, ≤ 1,5 s) avec flou vertical proportionnel à la vitesse (≤ 0,12 em) ; arrêt sur le mot clé en accent (×1,12 → 1, M.easeIn), case resserrée à sa largeur et trait d\'accent qui se tire dessous ; push-in 1,2 %/s ; entrée et sortie de 0,3 em (M.easeIn / M.easeOut). Case sous la phrase en 9:16 si besoin ; la phrase est réduite (quitte à passer sous --titre-min) si le mot le plus large du rouleau dépasse 88 % de la largeur (78 % en 9:16).',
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
      // Ajustement : le mot le plus large du rouleau tient dans la largeur utile (88 %, 78 % en 9:16), quitte à passer sous --titre-min
      const fit = () => {
        t.style.fontSize = '';
        const max = (box.clientWidth < box.clientHeight ? .78 : .88) * box.clientWidth * .96, wMax = Math.max(...[...reel.children].map(c => c.scrollWidth));
        if (wMax > max) t.style.fontSize = em() * max / wMax + 'px';
      };
      fit(); document.fonts && document.fonts.ready.then(fit);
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
