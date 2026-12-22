"""Tests de plans.py et du contrôle avant rendu : python3 -m unittest tests/test_plans.py"""
import copy, json, pathlib, re, subprocess, sys, tempfile, unittest

R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import plans, rendu  # noqa: E402

BON = {"fin": 10, "faits": {"1804": "source"}, "plans": [
    {"id": 1, "debut": 0, "fin": 6, "voix": "En 1804, un tisserand", "intention": "epoque", "type": "video", "prompt": "atelier", "surface": .6, "cout": .3,
     "techniques": ["titre-derriere"], "premier_visible": 0, "sons": ["atelier"], "raccord": {"geste": "plonge", "pourquoi": "dans la carte"},
     "elements": [{"mot": "1804", "t": 1, "entree": "tombe", "px": 370}, {"mot": "tisserand", "t": 3, "entree": "monte", "px": 84}]},
    {"id": 2, "debut": 6, "fin": 10, "voix": "Un trou, le fil se lève", "intention": "mecanisme", "type": "3d", "surface": .8, "premier_visible": 6,
     "sons": ["clic"], "raccord": {"geste": "fin"}, "elements": [{"mot": "Un trou", "t": 6.5, "entree": "glisse", "px": 84}]}]}


class PlansTest(unittest.TestCase):
    def err(self, f, budget=2):
        d = copy.deepcopy(BON); f(d); return "\n".join(plans.verifier(d, budget)[0])

    def test_bon_plan(self):
        self.assertEqual(self.err(lambda d: None), "")

    def test_chiffre_dans_un_nom_ignore(self):
        self.assertEqual(self.err(lambda d: d["plans"][1].update(voix="Un trou, dans N8N, le fil se lève")), "")

    def test_defauts_refuses(self):
        cas = [(lambda d: d["plans"][0].update(type="2d"), "se montre en video"), (lambda d: d["plans"][1].update(debut=6.5), "trou"),
               (lambda d: d["plans"][0].update(premier_visible=1), "écran vide"), (lambda d: d["plans"][0].update(surface=.2), "40 %"),
               (lambda d: d["faits"].clear(), "sans source"), (lambda d: d["plans"][0].update(cout=3), "au-dessus de 2.00"),
               (lambda d: d["plans"][0].update(techniques=[]), "derrière la personne"), (lambda d: d["plans"][0].pop("prompt"), "sans prompt"),
               (lambda d: d["plans"][0]["elements"][0].update(px=20), "sous 36"), (lambda d: d["plans"][0]["elements"][0].update(mot="1913"), "pas dit"),
               (lambda d: d["plans"][0].pop("sons"), "aucun son"), (lambda d: d["plans"][0].update(raccord={"geste": "file"}), "pourquoi")]
        for f, m in cas:
            with self.subTest(m): self.assertIn(m, self.err(f))

    def test_texte_trop_bref(self):
        def f(d): d["plans"][0]["elements"][1].update(t=5.7, quoi="« un tisserand »")
        self.assertIn("lisible 0.30 s", self.err(f))
        def g(d): f(d); d["plans"][0]["elements"][1]["jusqua"] = 6.8
        self.assertNotIn("lisible", self.err(g))

    def test_personnage_sans_reference(self):
        def f(d):
            for p in d["plans"]: p["personnage"] = "lea"
        self.assertIn("sans image de référence", self.err(f))
        self.assertEqual(self.err(lambda d: (f(d), d.update(personnages={"lea": {"reference": "2-generes/lea.png"}}))), "")

    def test_diaporama_refuse(self):
        def f(d):
            d["fin"] = 16
            d["plans"] += [{"id": i, "debut": 4 + 2 * i, "fin": 6 + 2 * i, "intention": "donnee", "type": "2d", "surface": .6, "premier_visible": 4 + 2 * i, "sons": ["x"],
                            "raccord": {"geste": "coupe"}, "elements": [{"mot": "a", "t": 5 + 2 * i}]} for i in (3, 4, 5)]
        self.assertIn("3 plans 2D de suite", self.err(f))
        self.assertNotIn("de suite", self.err(lambda d: (f(d), d.update(niveau="simple"))))

    def test_niveau_simple_garde_les_controles_de_base(self):
        self.assertIn("40 %", self.err(lambda d: (d.update(niveau="simple"), d["plans"][0].update(surface=.1))))

    def test_rendu_final_refuse_un_mauvais_plan(self):
        with tempfile.TemporaryDirectory() as t:
            t = pathlib.Path(t); self.assertTrue(rendu.prevol(t, {}))   # pas de plans.json : rien ne change
            d = copy.deepcopy(BON); d["plans"][0]["surface"] = .1; (t / "plans.json").write_text(json.dumps(d))
            self.assertFalse(rendu.prevol(t, {})); self.assertTrue(rendu.prevol(t, {"sans-prevol": True}))

    def test_skill_et_script_disent_pareil(self):
        s = (R / "skills/direction-premium/SKILL.md").read_text(encoding="utf-8")
        for x in plans.TYPES | plans.GESTES: self.assertIn(f"`{x}`", s)
        ex = json.loads(re.search(r"```json\n(.+?)```", s, re.S).group(1)); ex["plans"][0]["raccord"] = {"geste": "fin"}; ex["fin"] = 6.2; ex["plans"][0]["elements"].append({"mot": "étape", "t": 3.5, "entree": "monte"})
        self.assertEqual(plans.verifier(ex)[0], [])

    def test_socle_sans_marque(self):
        for f in (R / "library/premium").rglob("*.*"):
            if f.suffix in (".css", ".js", ".html") and not f.name.startswith("._"): self.assertNotRegex(f.read_text(encoding="utf-8").lower(), "illith|montserrat|poppins")


if __name__ == "__main__":
    unittest.main()
