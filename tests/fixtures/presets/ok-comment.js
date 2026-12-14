// Témoin de test : couleurs et eases cités en commentaire seulement (ex. « #E6007E », 'expo.out', Math.random).
/* Bloc : rgba(230,0,126,.5) et repeat: -1 ne sont pas du code. */
MotionLib.register('ok-comment', () => ({
  cat: 'Fonds', name: 'Témoin commentaires', duree: 2,
  desc: 'Commentaires ignorés par les règles.', use: 'Test du build',
  html: (p, esc) => `<div class="t" data-u="https://exemple.fr/a" style="color:var(--text)">${esc(p.texte || '')}</div>`,
  build(r, tl, _T, p, M) {
    const re = /\/\//g;   // une regex avec deux barres n'ouvre pas de commentaire
    tl.to(r.firstChild, { opacity: 1, duration: M.dur, ease: M.easeIn }, 0); // 'power3.out' en commentaire
  },
}));
