"""Tests de style.py (stdlib unittest) : python3 -m unittest tests/test_style.py"""
import json, os, sys, unittest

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

    def test_carte_derives_surface2(self):
        t = style.tokens({"couleurs": {"fond": "#F4F4F4", "carte": "#FFFFFF"}, "polices": {}})
        self.assertLessEqual(lum(t["surface-2"]), lum("#FFFFFF")); self.assertGreater(lum(t["surface-2"]), lum("#F4F4F4") - 0.05)
        d = style.tokens({"couleurs": {"fond": "#0B0B10", "carte": "#16161F"}, "polices": {}})
        self.assertGreater(lum(d["surface-2"]), lum("#16161F"))

    def test_design_base_feeds_derivations(self):
        t = style.tokens({"couleurs": {"accent": "#27E1C1"}, "polices": {}, "design": {"accent": "#FF0000"}})
        ref = style.tokens({"couleurs": {"accent": "#FF0000"}, "polices": {}})
        for k in ("accent-light", "accent-dark", "glow", "accent-2"):
            self.assertEqual(t[k], ref[k])
        self.assertEqual(t["glow"], "rgba(255,0,0,.55)")
        l = style.tokens({"couleurs": {}, "polices": {}, "design": {"bg": "#F4F4F4"}})
        self.assertLess(lum(l["text"]), 0.2); self.assertLess(lum(l["surface"]), lum("#F4F4F4"))

    def test_design_derived_token_wins(self):
        t = style.tokens({"couleurs": {"accent": "#27E1C1"}, "polices": {}, "design": {"accent": "#FF0000", "accent-light": "#FFFFFF"}})
        self.assertEqual(t["accent-light"], "#FFFFFF")

    def test_accent2_secondaire_and_same_primaire(self):
        t = style.tokens({"couleurs": {"accent": "#27E1C1", "secondaire": "#112233"}, "polices": {}})
        self.assertEqual(t["accent-2"], "#112233")
        u = style.tokens({"couleurs": {"accent": "#27E1C1", "primaire": "#27E1C1"}, "polices": {}})
        self.assertNotIn(u["accent-2"], ("#27E1C1", "#7B3CFF"))

    def test_shape_tokens_and_hex_ok(self):
        t = style.tokens({"couleurs": {}, "polices": {}})
        for k in ("card-bg", "card-edge", "btn-bg", "btn-shadow", "dot", "halo-strength", "text-halo"):
            self.assertIn(k, t)
        self.assertTrue(style.hex_ok("#7C5CFF")); self.assertFalse(style.hex_ok("7C5CFF")); self.assertFalse(style.hex_ok(None))

    def test_with_source(self):
        t, src = style.tokens({"couleurs": {"accent": "#27E1C1"}, "polices": {}, "design": {"bg": "#000000"}}, with_source=True)
        self.assertEqual(src["bg"], "design"); self.assertEqual(src["accent"], "couleurs"); self.assertEqual(src["accent-light"], "calcul")
        self.assertEqual(src["success"], "defaut")


TPL_JSON = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "templates", "style", "style.json")


class CssDesignTest(unittest.TestCase):
    def test_css_keeps_old_vars_and_adds_tokens(self):
        s = json.load(open(TPL_JSON)); s["nom"] = "t"; s["version"] = 1; s["couleurs"]["accent"] = "#27E1C1"
        c = style.css(s, [])
        self.assertIn("--couleur-accent: #27E1C1;", c); self.assertIn("--titre-min:", c)
        self.assertIn("--accent: #27E1C1;", c); self.assertIn("--bg:", c); self.assertIn("--font-title:", c)
        self.assertLess(c.index("--logo-marge"), c.index("--accent:"))

    def test_design_md_roundtrip(self):
        md = style.design_md({"nom": "t", "couleurs": {"accent": "#27E1C1"}, "polices": {}})
        self.assertIn("```tokens", md); self.assertIn("--accent: #27E1C1", md)

    def test_palette_includes_derived(self):
        s = {"couleurs": {"accent": "#27E1C1"}, "polices": {}}
        p = style.palette(s)
        self.assertIn("#27E1C1", p); self.assertIn(style.tokens(s)["accent-light"], p)
        self.assertEqual(len(p), len(set(p)))
        self.assertTrue(all(style.hex_ok(h) for h in p))

    def test_template_has_design_block(self):
        self.assertEqual(json.load(open(TPL_JSON))["design"], {})


if __name__ == "__main__":
    unittest.main()
