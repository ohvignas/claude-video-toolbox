// Phrase tapée : une barre de saisie en verre, la phrase s'y tape lettre par lettre, puis on appuie sur « envoyer ».
// Entrée : la barre sort du flou (échelle 0,92 → 1, flou 8 → 0 px, M.dur, M.easeIn).
// Vie : frappe régulière (au plus 0,045 s par lettre, toute la phrase tient dans 45 % du clip), curseur d'accent qui suit la dernière lettre
// et clignote (période 0,8 s) une fois la frappe finie ; le bouton d'envoi s'enfonce (×0,9) et lance une onde (anneau ×1 → 1,25) ;
// push-in lent de la barre (1,5 %/s, au plus 5 %). Sortie : la barre monte de 0,4 em et s'efface (M.easeOut).
MotionLib.register('phrase-tapee', ({ span, vie, fr, icon }) => ({
  cat: 'Texte & titres', name: 'Phrase tapée', duree: 3.5,
  use: 'Prompt d\'IA, recherche, message de chat, « je demande à l\'outil… »',
  desc: 'Barre de saisie en verre (88 % de large au plus, coins --radius-sm) ; texte de 16,3 px dans les deux formats (réf. 480×270, soit 65 px en sortie, ≥ --texte-min ; deux lignes équilibrées en 9:16 si la phrase ne tient pas) tapé à 0,045 s/lettre au plus (≤ 45 % du clip), mot clé en accent ; curseur qui suit la frappe puis clignote (0,8 s) ; bouton d\'envoi enfoncé ×0,9 avec onde ×1,25 ; push-in 1,5 %/s ; entrée flou 8 px (M.dur, M.easeIn), sortie 0,4 em vers le haut (M.easeOut).',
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
