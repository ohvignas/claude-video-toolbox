// Logo en lumière : le logo du style sort de l'ombre derrière un reflet blanc qui balaie de gauche à droite.
// Le balayage est dessiné dans le canvas du logo (reflet limité à sa forme, jamais un rectangle), image par image.
// Entrée : le front de révélation et le reflet (largeur 34 % du logo, incliné de 20°) traversent le logo en 1,1 s au plus (M.easeIn),
// le logo s'allume de 35 % à 100 % de luminosité ; une traînée anamorphique (140 % de large, 1 % de haut) s'ouvre à la fin du balayage.
// Vie : halo d'accent qui respire (période 4 s), lueur du contour, second reflet discret au 3/5 du clip, push-in 1,2 %/s (≤ 4 %).
// Sortie : le logo s'éteint en flou 8 px (M.easeOut). Fond clair : la lueur est remplacée par une ombre portée d'accent.
MotionLib.register('logo-lumiere', ({ span, vie, esc, logo, fondClair }) => ({
  cat: 'Logo & marque', name: 'Logo en lumière', duree: 4.5,
  use: 'Signature de fin sur fond sombre : le logo « s\'allume » au passage d\'un reflet',
  desc: 'Reflet blanc incliné 20° (34 % du logo) qui balaie le logo du style en ≤ 1,1 s (M.easeIn) et le révèle derrière lui (luminosité 35 → 100 %) ; traînée anamorphique 140 % × 1 % à la fin du balayage ; halo qui respire (4 s), lueur du contour, second reflet à 60 % du clip, push-in 1,2 %/s (≤ 4 %) ; ligne de texte optionnelle ; sortie : extinction floue 8 px (M.easeOut). Logo : style/logos/, repli du plugin.',
  params: { texte: '' },
  html: (p, esc) => `<div class="lg ll"><i class="lg-halo"></i><div class="lg-stage" style="--r:${(logo.get() || { ratio: 1 }).ratio}"><canvas class="lg-c ll-c"></canvas></div><i class="ll-streak"></i>${p.texte ? `<div class="lg-n">${esc(p.texte)}</div>` : ''}</div>`,
  build(r, tl, _T, p, M) {
    const $ = s => r.querySelector(s), box = $('.lg'), stage = $('.lg-stage'), cv = $('.ll-c'), halo = $('.lg-halo'), streak = $('.ll-streak'), nm = $('.lg-n');
    const D = span(r, tl, 4.5), clair = fondClair(), l = logo.get() || (logo.into(cv), null);
    const dIn = Math.min(M.dur, D / 4), dOut = Math.min(.55, D / 6), sw = Math.min(1.1, D * .25), t0 = .15, eS = gsap.parseEase(M.easeIn);
    const src = l && l.canvas, W = src ? src.width : 512, H = src ? src.height : 512;
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const q = tmp.getContext('2d');
    cv.style.filter = clair ? 'drop-shadow(0 .6cqmin 1.6cqmin color-mix(in srgb, var(--accent) 45%, transparent))' : 'drop-shadow(0 0 2.2cqmin var(--glow))';
    // Une passe de reflet : bande blanche inclinée de centre u (0 → 1 = bord gauche → bord droit), intensité a
    const bande = (u, a) => {
      const bw = W * .34, cx = (u * 1.5 - .25) * W, g = q.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${.85 * a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      q.save(); q.globalCompositeOperation = 'source-atop'; q.translate(cx, H / 2); q.transform(1, 0, -Math.tan(20 * Math.PI / 180), 1, 0, 0); q.translate(-cx, -H / 2);
      q.fillStyle = g; q.fillRect(cx - bw, -H, bw * 2, H * 3); q.restore();
    };
    const dessiner = t => {
      if (!src) return;
      const u = Math.max(0, Math.min(1, (t - t0) / sw)), s = eS(u), s2 = Math.max(0, Math.min(1, (t - D * .6) / .9));
      q.clearRect(0, 0, W, H); q.globalCompositeOperation = 'source-over'; q.filter = `brightness(${(.35 + .65 * s).toFixed(3)})`; q.drawImage(src, 0, 0); q.filter = 'none';
      // Révélation : tout ce qui est à droite du front est masqué (bord doux de 12 % de la largeur)
      const fx = (s * 1.5 - .25) * W + W * .08, g = q.createLinearGradient(fx - W * .12, 0, fx, 0);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      q.globalCompositeOperation = 'destination-in'; q.fillStyle = g; q.fillRect(0, 0, W, H);
      if (u > 0 && u < 1) bande(s, Math.sin(Math.PI * Math.min(1, u * 1.15)));
      if (s2 > 0 && s2 < 1) bande(s2, .35 * Math.sin(Math.PI * s2));
      c.clearRect(0, 0, W, H); c.drawImage(tmp, 0, 0);
    };
    if (nm) tl.fromTo(nm, { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dIn, ease: M.easeIn }, t0 + sw);
    tl.fromTo(streak, { opacity: 0, scaleX: .1 }, { keyframes: [{ opacity: .9, scaleX: 1, duration: .35, ease: M.easeIn }, { opacity: 0, scaleX: 1.15, duration: .6, ease: M.easeOut }] }, t0 + sw * .75)
      .to([stage, nm].filter(Boolean), { opacity: 0, filter: 'blur(8px)', duration: dOut, ease: M.easeOut }, D - dOut);
    vie(tl, D, (t, e) => {
      dessiner(t);
      gsap.set(halo, { opacity: e * (.75 + .25 * Math.sin(2 * Math.PI * t / 4)) * Math.min(1, Math.max(0, (t - t0) / sw)), scale: .9 + .1 * e });
      gsap.set(box, { scale: 1 + Math.min(.04, .012 * t) });
    }, { M });
  },
}));
