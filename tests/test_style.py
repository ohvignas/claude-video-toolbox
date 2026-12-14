"""Tests de style.py (stdlib unittest) : python3 -m unittest tests/test_style.py"""
import os, sys, unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
import style


def lum(h):
    """Luminance relative WCAG."""
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


class TokensTest(unittest.TestCase):
    def test_empty_style_gives_defaut(self):
        t = style.tokens({"couleurs": {}, "polices": {}})
        self.assertEqual(t["bg"], "#07070B"); self.assertEqual(t["accent"], "#E6007E")
        self.assertEqual(t, style.DEFAUT_TOKENS)

    def test_orbit_like_mapping(self):
        t = style.tokens({"couleurs": {"primaire": "#7C5CFF", "accent": "#27E1C1", "fond": "#0B1020", "texte": "#F5F7FF"}, "polices": {}})
        self.assertEqual(t["accent"], "#27E1C1"); self.assertEqual(t["accent-2"], "#7C5CFF"); self.assertEqual(t["bg"], "#0B1020")
        self.assertNotEqual(t["accent-light"], "#FF4FA8")   # calculé depuis la marque, pas copié de defaut
        self.assertGreater(lum(t["accent-light"]), lum(t["accent"])); self.assertLess(lum(t["accent-dark"]), lum(t["accent"]))

    def test_accent_only_derives_accent2(self):
        t = style.tokens({"couleurs": {"accent": "#27E1C1"}, "polices": {}})
        self.assertNotIn(t["accent-2"], ("#27E1C1", "#7B3CFF"))

    def test_light_background(self):
        t = style.tokens({"couleurs": {"fond": "#F4F4F4"}, "polices": {}})
        self.assertLess(lum(t["surface"]), lum("#F4F4F4")); self.assertLess(lum(t["text"]), 0.2)

    def test_design_block_wins(self):
        t = style.tokens({"couleurs": {"accent": "#27E1C1"}, "polices": {}, "design": {"accent": "#FF0000"}})
        self.assertEqual(t["accent"], "#FF0000")

    def test_fonts_from_polices(self):
        t = style.tokens({"couleurs": {}, "polices": {"titre": {"famille": "Inter", "graisse": 700}}})
        self.assertIn("Inter", t["font-title"]); self.assertEqual(t["title-weight"], "700")

    def test_carte_and_texte_secondaire(self):
        t = style.tokens({"couleurs": {"carte": "#1A1A2E", "texte_secondaire": "#9999AA"}, "polices": {}})
        self.assertEqual(t["surface"], "#1A1A2E"); self.assertEqual(t["muted"], "#9999AA")

    def test_shape_tokens_and_hex_ok(self):
        t = style.tokens({"couleurs": {}, "polices": {}})
        for k in ("card-bg", "card-edge", "btn-bg", "btn-shadow", "dot", "halo-strength", "text-halo"):
            self.assertIn(k, t)
        self.assertTrue(style.hex_ok("#7C5CFF")); self.assertFalse(style.hex_ok("7C5CFF")); self.assertFalse(style.hex_ok(None))

    def test_with_source(self):
        t, src = style.tokens({"couleurs": {"accent": "#27E1C1"}, "polices": {}, "design": {"bg": "#000000"}}, with_source=True)
        self.assertEqual(src["bg"], "design"); self.assertEqual(src["accent"], "couleurs"); self.assertEqual(src["accent-light"], "calcul")
        self.assertEqual(src["success"], "defaut")


if __name__ == "__main__":
    unittest.main()
