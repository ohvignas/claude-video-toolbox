// Fond uni : aplat d'une couleur du style sous n'importe quel preset.
// Entrée : la vignette se pose (M.dur, M.easeIn). Vie : elle respire lentement jusqu'à la sortie (ease signature).
// Sortie : elle se relâche (M.easeOut) sur la dernière durée d'entrée du clip. Jamais un plan figé.
MotionLib.register('fond-uni', ({ span }) => ({
  cat: 'Fonds', name: 'Fond uni', duree: 8,
  use: 'Fond neutre par défaut sous n\'importe quelle animation',
  desc: 'Aplat de la couleur du style (fond, surface ou accent), avec une très légère vignette qui respire pour que le plan ne soit jamais figé.',
  params: { couleur: 'bg', vignette: true },
  signature: { ease: 'sine.inOut', raison: 'La respiration de la vignette doit être symétrique et sans à-coup, quel que soit le style.' },
  html: p => `<div class="fd" style="background:var(--${p.couleur})"><i class="vg" style="inset:0;box-shadow:inset 0 0 120px 20px rgba(0,0,0,.35)"></i></div>`,
  build(r, tl, _T, p, M) {
    const vg = r.querySelector('.vg'), D = span(r, tl, 8);
    if (!p.vignette) { vg.remove(); return; }
    const life = Math.max(0, D - 2 * M.dur);
    tl.fromTo(vg, { opacity: 0 }, { opacity: .6, duration: M.dur, ease: M.easeIn }, 0);
    if (life > 0) tl.to(vg, { opacity: 1, duration: life / 2, ease: 'sine.inOut', yoyo: true, repeat: 1 }, M.dur);
    tl.to(vg, { opacity: .4, duration: M.dur, ease: M.easeOut }, M.dur + life);
  },
}));
