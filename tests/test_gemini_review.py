"""gemini_review.py : validation des notes et construction de la requête, sans appel réseau."""
import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import gemini_review as g


def fake(note=8, skip=None):
    return {"notes": [{"id": c, "note": note, "preuve": "#1"} for c in g.CRITERES if c != skip],
            "constats": [], "plans": {"nombre": 3, "duree_moyenne_s": 1.5, "plus_long_s": 2, "plus_long_debut_s": 0},
            "verdict_prix": {"paie": True, "raison": "ok"}, "points_forts": []}


class GeminiReview(unittest.TestCase):
    def test_globale_est_le_minimum(self):
        r = fake(9); r["notes"][4]["note"] = 5   # M2
        _, par_expert, globale, _ = g.check(r)
        self.assertEqual(globale, 5); self.assertEqual(par_expert["monteur"], 5); self.assertEqual(par_expert["client"], 9)

    def test_ligne_manquante_refusee(self):
        with self.assertRaises(ValueError):
            g.check(fake(8, skip="S3"))

    def test_grille_couvre_toutes_les_lignes(self):
        txt = open(g.GRILLE, encoding="utf-8").read()
        for c in g.CRITERES:
            self.assertIn(f"| {c} |", txt)

    def test_requete_video_et_planches(self):
        with tempfile.TemporaryDirectory() as d:
            v = os.path.join(d, "v.mp4"); s = os.path.join(d, "s.jpg")
            subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=320x180:d=1",
                            "-f", "lavfi", "-i", "sine=d=1", "-shortest", v], check=True)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=64x64", "-frames:v", "1", s], check=True)
            px = g.proxy(v, d)
            m = g.build_messages(px, [s, s], {}, "grille", "", [], 10000, 8)
        types = [c["type"] for c in m[1]["content"]]
        self.assertEqual(types.count("video_url"), 1)
        self.assertEqual(types.count("image_url"), 2)
        self.assertTrue(m[1]["content"][1]["video_url"]["url"].startswith("data:video/mp4;base64,"))


if __name__ == "__main__":
    unittest.main()
