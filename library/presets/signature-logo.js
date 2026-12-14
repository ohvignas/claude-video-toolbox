// Signature logo : le logo du style tourne et se pose, un reflet le traverse, le nom s'écrit lettre à lettre dessous.
// Entrée : logo ×0,4 → 1, rotation −20° → 0, flou 12 → 0 px (0,9 s au plus, ressort back.out(1.6)) ; reflet blanc qui traverse le logo
// (0,8 s, M.easeIn, limité à sa forme) ; nom lettre à lettre (M.stagger / 2 + 0,01 s par lettre, flou 6 → 0 px, M.easeIn), puis ligne de texte.
// Vie : le logo flotte (±1,2 % de sa hauteur, période 3,4 s) et sa lueur respire ; push-in 1 %/s (≤ 4 %).
// Sortie : tout grossit de 6 % en se floutant (10 px) et s'efface (M.easeOut).
MotionLib.register('signature-logo', ({ span, vie, esc, logo }) => ({
  cat: 'Logo & marque', name: 'Signature logo', duree: 4,
  use: 'Intro ou outro de film : logo + nom de la marque',
  desc: 'Logo du style (≈ 36 % de la largeur, 56 % en 9:16) qui arrive en tournant de −20° et grossit ×0,4 → 1 (≤ 0,9 s, back.out(1.6)), reflet qui le traverse en 0,8 s (M.easeIn), nom (≥ --titre-min en 16:9) écrit lettre à lettre (M.stagger / 2 + 0,01 s) avec ligne de texte optionnelle (≥ --texte-min) ; logo qui flotte de ±1,2 % (3,4 s), push-in 1 %/s (≤ 4 %) ; sortie : ×1,06 et flou 10 px (M.easeOut). Logo : style/logos/, repli du plugin.',
  params: { nom: 'Votre marque', ligne: '' },
  signature: { ease: 'back.out(1.6)', raison: 'Le logo se pose comme un objet qui rebondit : un léger dépassement, puis il s\'immobilise.' },
  html: (p, esc) => `<div class="lg sg"><i class="lg-halo"></i><div class="lg-stage sg-stage" style="--r:${(logo.get() || { ratio: 1 }).ratio}"><canvas class="lg-c"></canvas><canvas class="lg-c sg-gl"></canvas></div><div class="lg-n sg-nm">${esc(p.nom)}</div>${p.ligne ? `<div class="sg-l">${esc(p.ligne)}</div>` : ''}</div>`,
  build(r, tl, _T, p, M) {
    const $ = s => r.querySelector(s), box = $('.lg'), stage = $('.sg-stage'), cv = $('.lg-c'), gl = $('.sg-gl'), halo = $('.lg-halo'), nm = $('.sg-nm'), ln = $('.sg-l');
    const D = span(r, tl, 4), l = logo.into(cv), dIn = Math.min(.9, D / 4), dOut = Math.min(.5, D / 6);
    const chars = SplitText.create(nm, { type: 'chars' }).chars;
    // Reflet : bande blanche inclinée, découpée dans la forme du logo (destination-in), jouée par la timeline
    const W = l ? l.canvas.width : 512, H = l ? l.canvas.height : 512; gl.width = W; gl.height = H;
    const g = gl.getContext('2d'), o = { u: 0 }, eS = gsap.parseEase(M.easeIn);
    const reflet = u => {
      g.clearRect(0, 0, W, H); if (!l || u <= 0 || u >= 1) return;
      const bw = W * .3, cx = (eS(u) * 1.5 - .25) * W, gr = g.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'source-over'; g.save(); g.translate(cx, H / 2); g.transform(1, 0, -.36, 1, 0, 0); g.translate(-cx, -H / 2);
      g.fillStyle = gr; g.fillRect(cx - bw, -H, bw * 2, H * 3); g.restore();
      g.globalCompositeOperation = 'destination-in'; g.drawImage(l.canvas, 0, 0);
    };
    tl.fromTo(stage, { scale: .4, rotation: -20, opacity: 0, filter: 'blur(12px)' }, { scale: 1, rotation: 0, opacity: 1, filter: 'blur(0px)', duration: dIn, ease: 'back.out(1.6)' }, 0)
      .fromTo(o, { u: 0 }, { u: 1, duration: .8, ease: 'none', onUpdate: () => reflet(o.u) }, dIn * .7)
      .fromTo(chars, { opacity: 0, y: 10, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: M.dur / 2, ease: M.easeIn, stagger: Math.min(M.stagger / 2 + .01, D * .3 / Math.max(1, chars.length)) }, dIn * .8)
      .to([box.querySelector('.lg-stage'), nm, ln].filter(Boolean), { scale: 1.06, opacity: 0, filter: 'blur(10px)', duration: dOut, ease: M.easeOut }, D - dOut);
    if (ln) tl.fromTo(ln, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: M.dur, ease: M.easeIn }, dIn + .5);
    vie(tl, D, (t, e) => {
      gsap.set(halo, { opacity: e * (.7 + .3 * Math.sin(2 * Math.PI * t / 3.4)) * Math.min(1, t / dIn), scale: .9 + .1 * e });
      gsap.set(cv, { y: `${(1.2 * Math.sin(2 * Math.PI * t / 3.4)).toFixed(3)}%` });
      gsap.set(box, { scale: 1 + Math.min(.04, .01 * t) });
    }, { M });
  },
}));
