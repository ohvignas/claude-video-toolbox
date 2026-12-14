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
