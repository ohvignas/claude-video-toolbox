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
