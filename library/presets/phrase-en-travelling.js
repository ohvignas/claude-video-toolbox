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
  desc: 'Ligne unique de 36 px (réf. 480×270, ≥ --titre-min ; en 9:16 au plancher --titre-min, 18 px, pour qu\'une plus grande part de la phrase reste lisible) ; chaque mot apparaît (0,3 em, M.dur / 2, M.easeIn) et la caméra glisse pour le poser à 62 % de la largeur (0,4 s, M.easeIn) ; fin de phrase centrée au dernier mot (les mots qui précèdent s\'effacent) ; mots lus en gris (--muted) qui se dissolvent dans le bord gauche en fondu (14 %) ; pictogramme en pastille d\'accent posé avec rebond (back.out(2.5), -30° → 0) ; dérive 1,5 %/s ; sortie : glisse de 6 % et s\'efface (M.easeOut).',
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
