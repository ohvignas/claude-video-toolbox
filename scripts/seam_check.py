#!/usr/bin/env python3
"""Couture de boucle : diff(dernière→première) vs pas médian."""
import sys, imageio.v3 as iio, numpy as np
fr = [f.mean(axis=2) for f in iio.imiter(sys.argv[1])]
steps = [np.abs(fr[i] - fr[i - 1]).mean() for i in range(1, len(fr))]
seam = np.abs(fr[0] - fr[-1]).mean(); med = float(np.median(steps))
ok = seam <= med * 1.5
print(f"seam={seam:.3f} median_step={med:.3f} ratio={seam/max(med,1e-9):.2f} {'PASS' if ok else 'FAIL'}")
sys.exit(0 if ok else 1)
