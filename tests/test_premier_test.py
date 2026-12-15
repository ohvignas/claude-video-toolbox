import pathlib, sys, unittest
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import premier_test as pt


class PremierTest(unittest.TestCase):
    def test_composition(self):
        s = pt.composition('Léa & "Co" *x*')
        self.assertIn("Léa &amp; &quot;Co&quot; x", s)
        self.assertIn('data-duration="10">', s); self.assertNotIn("three", s.lower()); self.assertIn("precharger()", s)

    def test_presets_existent(self):
        import re
        for i in re.findall(r'data-preset="([^"]+)"', pt.composition("x")):
            self.assertTrue((R / "library" / "presets" / f"{i}.js").exists(), i)

    def test_vertical(self):
        s = pt.composition("x", "9:16")
        self.assertIn('data-width="1080" data-height="1920"', s); self.assertNotIn("1920px;height:1080px", s)


if __name__ == "__main__":
    unittest.main()
