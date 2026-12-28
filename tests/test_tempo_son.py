import pathlib, sys, unittest
import numpy as np
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import tempo, fichier_check as fc, sons


def img(v, h=36, w=64):
    return np.full((h, w, 3), v, np.uint8)


class Tempo(unittest.TestCase):
    def test_mesurer(self):
        self.assertEqual(tempo.mesurer(img(0), img(0)), [0.0, 0.0, 0.0])
        self.assertEqual(tempo.mesurer(img(0), img(200))[0], 1.0)
        self.assertEqual(tempo.mesurer(img(0), img(10))[0], 0.0)          # sous le seuil de grain

    def test_creux_et_fenetres(self):
        # 3 s qui bougent (damier alterné) puis 3 s immobiles
        mobiles = [img(0 if i % 2 else 200) for i in range(30)]
        fixes = [img(100)] * 31
        rows = tempo.lignes(mobiles + fixes)
        r = tempo.resume(rows, 6.1, queue=0.0, fenetre=1.0)
        self.assertTrue(r["creux"], r)
        self.assertGreaterEqual(r["creux"][0]["debut"], 2.8)
        self.assertEqual(len(r["a_regarder"]), 3)
        self.assertLess(r["a_regarder"][0]["zone_moyenne"], r["le_plus_actif"]["zone_moyenne"])

    def test_entrees_invalides(self):
        with self.assertRaises(ValueError): tempo.resume([{"t": 1.0, "zone": 0, "centre": 0, "bords": 0}], 1.0, queue=2.0)


class FichierCheck(unittest.TestCase):
    def test_irregularites(self):
        pts = [i / 30 for i in range(10)]
        self.assertEqual(fc.irregularites(pts, 30), [])
        pts[5] += 0.02                                                    # une image en retard : 2 intervalles faux
        self.assertEqual(fc.irregularites(pts, 30), [5, 6])
        self.assertEqual(fc.irregularites([0, 1 / 30, 3 / 30], 30), [2])  # image perdue

    def test_ecarts_spec(self):
        self.assertEqual(fc.ecarts_spec({"codec_name": "h264", "pix_fmt": "yuv420p"}, {"codec_name": "h264", "pix_fmt": "yuv420p"}, "v"), [])
        self.assertEqual(len(fc.ecarts_spec({"codec_name": "hevc"}, {"codec_name": "h264"}, "v")), 1)

    def test_eclairs(self):
        g = np.full((7, 9, 16), 50.0, np.float32)
        self.assertEqual(fc.eclairs(g), [])
        g[3, 2, 4] = 250                                                  # une cellule, une image
        self.assertEqual(fc.eclairs(g), [(3, 2, 4)])
        g[4, 2, 4] = 250                                                  # deux images de suite : pas un éclair
        self.assertEqual(fc.eclairs(g), [])


class Sons(unittest.TestCase):
    def test_muet_voulu(self):
        import subprocess, tempfile
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d, "m.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=blue:s=64x64:d=1:r=10", "-pix_fmt", "yuv420p", str(f)], check=True)
            self.assertEqual(sons.main(["mesure", str(f)]), 1)           # son perdu : alerte
            self.assertEqual(sons.main(["mesure", str(f), "--muet"]), 0)  # film muet voulu : PASS

    def test_grille(self):
        g = sons.grille(120, 30)
        self.assertEqual(g["images_par_temps"], 15.0); self.assertEqual(g["images_par_mesure"], 60.0)
        self.assertEqual(g["images"][:4], [0, 15, 30, 45])
        g = sons.grille(128, 30, depart=0.5)
        self.assertAlmostEqual(g["images_par_temps"], 14.062, places=2)
        self.assertEqual(g["images"][0], 15)                              # arrondi par temps, pas cumulé
        with self.assertRaises(ValueError): sons.grille(0)

    def test_catalogue(self):
        c = sons.catalogue()
        self.assertEqual(len(c["sons"]), 52)
        rej = {r["id"] for r in c["rejetes"]}
        self.assertFalse(rej & {s["id"] for s in c["sons"]})              # un son rejeté n'est jamais proposé
        for s in c["sons"]:
            self.assertIn(s["licence"], c["licences"])
            self.assertTrue(s["file_url"] or s["member"])
        for t in c["musique"]:
            self.assertIn(t["licence"], c["licences"])
            if t["licence"] == "cc-by-4.0":
                self.assertTrue(t["credit"], t["id"])                     # CC BY : crédit obligatoire fourni

    def test_filtres(self):
        c = sons.catalogue()
        self.assertTrue(all(s["role"] in {"click.soft", "click.hard"} for s in sons.filtrer_sons(c, "clic")))
        for t in sons.filtrer_musique(c, energie="2-3", bpm="95-125"):
            self.assertTrue(2 <= t["energy"] <= 3 and 95 <= t["bpm_measured"] <= 125)
        self.assertTrue(all(not t.get("credit") for t in sons.filtrer_musique(c, cc0=True)))

    def test_credit_et_nom(self):
        c = sons.catalogue()
        cc = next(t for t in c["musique"] if t["licence"] == "cc-by-4.0")
        self.assertIn(cc["artist"].split()[0], sons.ligne_credit(cc, c["licences"]))
        mk = next(s for s in c["sons"] if s["file_url"])
        self.assertTrue(sons.nom_fichier(mk).startswith(mk["id"]))

    def test_verdicts(self):
        bon = dict(lufs=-16.0, crete_vraie_dbtp=-2.0, niveau_moyen_db=-20.0, derniere_demi_seconde_db=-30.0, premiere_seconde_db=-24.0)
        self.assertTrue(all(ok for _, ok, _ in sons.verdicts(bon)))
        self.assertFalse(all(ok for _, ok, _ in sons.verdicts(dict(bon, lufs=-25.0))))
        self.assertFalse(sons.verdicts(dict(bon, lufs=None))[0][1])       # film muet = alerte


if __name__ == "__main__":
    unittest.main()
