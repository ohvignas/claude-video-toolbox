"""Une seule page de storyboard, un visuel par scène. python3 -m unittest tests/test_storyboard.py"""
import json, pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import storyboard as sb  # noqa: E402


class Storyboard(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.m = pathlib.Path(self.t.name); (self.m / "storyboard/img").mkdir(parents=True)
        self.d = {"fin": 65, "plans": [{"id": i, "debut": n * 30, "fin": n * 30 + 30, "type": "video", "cout": c, "sujet": f"sujet {i} <b>", "voix": f"voix {i}"} for n, (i, c) in enumerate((("1", .2), ("2a", 0)))]}
        (self.m / "plans.json").write_text(json.dumps(self.d))
    def tearDown(self): self.t.cleanup()
    def img(self, i, c): (self.m / f"storyboard/img/p{i}.jpg").write_bytes(c)

    def test_refuse_une_scene_sans_visuel(self):
        self.img("1", b"a")
        with self.assertRaisesRegex(ValueError, "sans visuel : 2a"): sb.images(self.m, self.d["plans"])
        self.assertEqual(sb.main([str(self.m), "T"]), 1); self.assertFalse((self.m / "storyboard/index.html").exists())

    def test_refuse_la_meme_image_deux_fois(self):
        self.img("1", b"a"); self.img("2a", b"a")
        with self.assertRaisesRegex(ValueError, "même image"): sb.images(self.m, self.d["plans"])

    def test_planche_puis_explications(self):
        self.img("1", b"a"); self.img("2a", b"b"); self.assertEqual(sb.main([str(self.m), "Titre", "--note", "8/10", "--budget", "2"]), 0)
        h = (self.m / "storyboard/index.html").read_text(encoding="utf-8")
        self.assertLess(h.index('class="pl"'), h.index("Scène par scène")); self.assertEqual(h.count("data:image/jpeg"), 2)
        for x in ('id="s2a"', "sujet 1 &lt;b&gt;", "voix 2a", "prix : 0,20 $ sur 2,00 $", "0:30 à 1:00", "note : 8/10"): self.assertIn(x, h)


if __name__ == "__main__":
    unittest.main()
