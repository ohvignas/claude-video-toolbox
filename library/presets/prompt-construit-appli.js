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
