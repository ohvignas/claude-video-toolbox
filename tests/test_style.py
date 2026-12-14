"""Tests de style.py (stdlib unittest) : python3 -m unittest tests/test_style.py"""
import json, os, re, pathlib, shutil, subprocess, sys, tempfile, unittest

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

    def test_css_quotes_value_with_semicolon(self):
        s = json.load(open(TPL_JSON)); s["nom"] = "t"; s["version"] = 1
        s.setdefault("design", {})["fonts-url"] = "https://f.test/css2?family=A:wght@600;700&display=swap"
        c = style.css(s, [])
        self.assertIn('--fonts-url: "https://f.test/css2?family=A:wght@600;700&display=swap";', c)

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


ROOT = pathlib.Path(__file__).resolve().parent.parent
LOGO = ROOT / "assets" / "logo.png"


class Hex3Test(unittest.TestCase):
    def test_three_digit_hex(self):
        self.assertTrue(style.hex_ok("#fff")); self.assertEqual(style.norm_hex("#fff"), "#FFFFFF")
        p = style.palette({"couleurs": {"accent": "#abc"}, "polices": {}})
        self.assertIn("#AABBCC", p); self.assertIn("#FFFFFF", p)   # btn-text par défaut "#fff"
        self.assertEqual(style.tokens({"couleurs": {"accent": "#abc"}, "polices": {}})["accent"], "#AABBCC")
        self.assertEqual(style.contrast("#fff", "#000"), 21.0)


class BundledTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(); self.root = pathlib.Path(self.tmp) / "Projets video"; self.root.mkdir()
        self.env = dict(os.environ, VIDEO_TOOLBOX_PROJECTS=str(self.root), VIDEO_TOOLBOX_HOME=str(pathlib.Path(self.tmp) / "vt"), HOME=self.tmp)
        self._old = os.environ.get("VIDEO_TOOLBOX_PROJECTS"); os.environ["VIDEO_TOOLBOX_PROJECTS"] = str(self.root)
        self.addCleanup(shutil.rmtree, self.tmp, True); self.addCleanup(self._restore)

    def _restore(self):
        os.environ.pop("VIDEO_TOOLBOX_PROJECTS", None)
        if self._old is not None:
            os.environ["VIDEO_TOOLBOX_PROJECTS"] = self._old

    def run_py(self, *a, cwd=None):
        return subprocess.run([sys.executable, str(ROOT / "scripts" / a[0]), *a[1:]], capture_output=True, text=True, env=self.env, cwd=cwd)

    def test_bundled_resolves(self):
        self.assertTrue(style.is_bundled(style.sdir("defaut")))
        self.assertEqual({"clair", "defaut", "minimal"} - {p.name for p in style.all_styles()}, set())

    def test_user_style_shadows_bundled(self):
        (self.root / "Styles" / "defaut").mkdir(parents=True); shutil.copy(TPL_JSON, self.root / "Styles" / "defaut" / "style.json")
        self.assertFalse(style.is_bundled(style.sdir("defaut")))
        self.assertEqual([p.parent.name for p in style.all_styles() if p.name == "defaut"], ["Styles"])

    def test_substring_fallback_prefers_user_styles(self):
        (self.root / "Styles" / "ma-chaine").mkdir(parents=True); shutil.copy(TPL_JSON, self.root / "Styles" / "ma-chaine" / "style.json")
        self.assertEqual(style.sdir("ma").name, "ma-chaine")   # "minimal" contient aussi "ma"
        self.assertEqual(style.sdir("mini").name, "minimal")   # aucun style utilisateur : repli sur le livré

    def test_bundled_voice_empty_and_check_notes(self):
        for n in ("defaut", "clair", "minimal"):
            self.assertEqual(style.load(style.sdir(n))["son"]["voix_elevenlabs"], "")
        d = style.new("Client V"); r = self.run_py("style.py", "check", "client-v"); self.assertEqual(r.returncode, 1)
        self.assertIn("voix ElevenLabs", r.stdout)

    def test_add_to_bundled_refuses(self):
        with self.assertRaises(SystemExit) as e:
            style.add("defaut", [str(LOGO)])
        self.assertIn("style.py new", str(e.exception))

    def test_new_from_bundled(self):
        d = style.new("Client X", base="clair")
        self.assertFalse(style.is_bundled(d)); self.assertTrue((d / "style.json").exists())
        self.assertEqual(style.load(d)["statut"], "brouillon"); self.assertNotIn("statut: livré", (d / "STYLE.md").read_text(encoding="utf-8"))
        self.assertEqual(style.add("Client X", [str(LOGO)])[0].split(" → ")[0], "logo.png")

    def test_new_project_defaults_to_defaut(self):
        r = self.run_py("projet.py", "new", "essai"); self.assertEqual(r.returncode, 0, r.stderr)
        p = next(self.root.glob("*-essai")); pm = (p / "PROJET.md").read_text(encoding="utf-8")
        self.assertIn("style: defaut (v1) → livré", pm); self.assertNotIn(str(ROOT), pm)
        self.assertTrue((p / "3-montage/style/style.css").exists())

    def test_current_falls_back(self):
        r = self.run_py("projet.py", "new", "essai", "--style", "minimal"); self.assertEqual(r.returncode, 0, r.stderr)
        p = next(self.root.glob("*-essai")); pm = p / "PROJET.md"
        pm.write_text(re.sub(r"^style:.*$", "style: aucun", pm.read_text(encoding="utf-8"), flags=re.M), encoding="utf-8")
        self.assertEqual(style.current(str(p))[1], "defaut")
        c = self.run_py("style.py", "current", str(p)); self.assertEqual(c.returncode, 0); self.assertIn("par défaut", c.stdout)

    def test_list_marks_bundled(self):
        r = self.run_py("style.py", "list"); self.assertIn("livré", r.stdout)

    def test_bundled_check_passes(self):
        for n in ("defaut", "clair", "minimal"):
            r = self.run_py("style.py", "check", n); self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_bundled_designs_match_spec(self):
        t = style.tokens(style.load(style.sdir("defaut"))); self.assertEqual(t, style.DEFAUT_TOKENS)
        c = style.tokens(style.load(style.sdir("clair"))); self.assertEqual((c["bg"], c["card-shadow"], c["title-weight"]), ("#F4F4F4", "5px 5px 0 #1A1A1A", "900"))
        m = style.tokens(style.load(style.sdir("minimal")))
        self.assertEqual((m["bg"], m["text"], m["glow"], m["halo-strength"], m["card-shadow"]), ("#0E0E10", "#F2F2F2", "transparent", "0%", "none"))
        self.assertIn("Inter", m["font-title"])

    def test_js_exposes_style(self):
        r = self.run_py("style.py", "js", "clair"); self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue(r.stdout.startswith("window.STYLE = ")); self.assertTrue(r.stdout.rstrip().endswith(";"))
        self.assertEqual(json.loads(r.stdout[len("window.STYLE = "):].rstrip().rstrip(";")), style.load(style.sdir("clair")))
        r = self.run_py("style.py", "js"); self.assertNotEqual(r.returncode, 0); self.assertIn("usage", r.stderr)

    def test_css_without_argument_prints_usage(self):
        r = self.run_py("style.py", "css"); self.assertNotEqual(r.returncode, 0); self.assertIn("usage", r.stderr); self.assertNotIn("Traceback", r.stderr)


class CheckVideoTest(unittest.TestCase):
    PAL = ["#07070B", "#E6007E", "#F4F4F4"]

    def frame(self, fn):
        import numpy as np
        h, w = 60, 80; y, x = np.mgrid[0:h, 0:w]; f = np.zeros((h, w, 3), float)
        return fn(f, x, y, w, h)

    def test_gradient_between_palette_colours_passes(self):
        import numpy as np
        a, b = np.array([0x07, 0x07, 0x0B], float), np.array([0xE6, 0x00, 0x7E], float)
        f = self.frame(lambda f, x, y, w, h: a + (b - a) * (x / (w - 1))[..., None])
        self.assertLess(style.offpalette_share(f, self.PAL), 0.03)

    def test_green_block_fails(self):
        f = self.frame(lambda f, x, y, w, h: f)
        f[:, :20] = (0x20, 0xA0, 0x20)   # 25 % de l'image en vert hors palette
        f[:, 20:] = (0x07, 0x07, 0x0B)
        self.assertGreater(style.offpalette_share(f, self.PAL), 0.03)

    def test_logo_colour_counts_when_in_palette(self):
        f = self.frame(lambda f, x, y, w, h: f + (0xFC, 0x6C, 0x54))   # orange du logo seul
        self.assertGreater(style.offpalette_share(f, self.PAL), 0.03)
        lc = style.logo_colors(style.sdir("defaut"))
        self.assertTrue(lc and style.offpalette_share(f, self.PAL + lc) < 0.03, lc)


if __name__ == "__main__":
    unittest.main()
