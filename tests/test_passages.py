"""4 passages au plus, seulement les plans qui bloquent, un seul rendu complet. python3 -m unittest tests/test_passages.py"""
import json, os, pathlib, sys, tempfile, time, unittest
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import passages as pa, rendu  # noqa: E402

D = lambda i, plan, g="bloquant": {"id": i, "plan": plan, "gravite": g, "defaut": "mot illisible", "correction": "décaler de 180 px"}


class Passages(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.p = pathlib.Path(self.t.name); m = self.p / "3-montage"; m.mkdir(); (self.p / "PROJET.md").write_text("x")
        (m / "plans.json").write_text(json.dumps({"plans": [{"id": str(i), "debut": i * 3, "fin": i * 3 + 3} for i in range(6)]})); (m / "index.html").write_text("x")

    def tearDown(self): self.t.cleanup()

    def tour(self, resolus=(), nouveaux=()):
        c = pa.en_cours(pa.ouvrir(self.p))
        for i in c["plans"]: f = pa.planche(self.p, c["n"], i); f.parent.mkdir(parents=True, exist_ok=True); f.write_text("img")
        return pa.clore(self.p, {"resultats": [{"id": i, "resolu": i in resolus, "preuve": "planche, image 4"} for i in c["defauts"]], "nouveaux": list(nouveaux)})

    def test_seuls_les_plans_qui_bloquent(self):
        pa.defauts(self.p, [D("A", 4), D("B", 1, "majeur"), D("C", 2, "mineur")])
        self.assertEqual(pa.ouvrir(self.p)["passages"][0]["plans"], ["1", "4"])

    def test_quatre_passages_au_plus(self):
        pa.defauts(self.p, [D(str(i), i) for i in range(5)])
        for i in range(4): self.assertIsNone(pa.fini(pa.lire(self.p))); self.tour([str(i)])
        with self.assertRaisesRegex(pa.Refus, "4 passages"): pa.ouvrir(self.p)
        self.assertIsNone(pa.refus_rendu(self.p))   # on rend, en disant ce qui reste
        self.assertIn("Dire à l'utilisateur", pa.texte(pa.lire(self.p)))

    def test_un_passage_inutile_arrete_tout(self):
        pa.defauts(self.p, [D("A", 1)]); e = self.tour(["A"], [D("N", 2)])   # un bloquant réparé, un autre créé
        self.assertFalse(e["passages"][0]["utile"])
        with self.assertRaisesRegex(pa.Refus, "rien amélioré"): pa.ouvrir(self.p)

    def test_rendu_complet_une_fois_et_apres_validation(self):
        self.assertIsNone(pa.refus_rendu(self.p))   # premier rendu : libre
        pa.defauts(self.p, [D("A", 1)]); self.assertIn("plans à corriger", pa.refus_rendu(self.p))
        self.tour(["A"]); self.assertIsNone(pa.refus_rendu(self.p)); pa.marquer_rendu(self.p)
        self.assertIn("déjà rendu", pa.refus_rendu(self.p)); self.assertIsNone(pa.refus_rendu(self.p, complet=False))

    def test_le_compteur_ne_repart_pas_apres_le_rendu(self):
        pa.defauts(self.p, [D("A", 1)]); self.tour(["A"]); pa.marquer_rendu(self.p); pa.defauts(self.p, [D("B", 2)])
        self.assertEqual(pa.ouvrir(self.p)["passages"][-1]["n"], 2)

    def test_pas_de_cloture_sans_preuve_ni_planche_fraiche(self):
        pa.defauts(self.p, [D("A", 1)]); pa.ouvrir(self.p); v = {"resultats": [{"id": "A", "resolu": True, "preuve": "image 3"}]}
        with self.assertRaisesRegex(pa.Refus, "planches absentes"): pa.clore(self.p, v)
        f = pa.planche(self.p, 1, "1"); f.parent.mkdir(parents=True); f.write_text("img"); os.utime(f, (time.time() - 99,) * 2)
        with self.assertRaisesRegex(pa.Refus, "plus vieilles"): pa.clore(self.p, v)
        os.utime(f)
        with self.assertRaisesRegex(pa.Refus, "preuve"): pa.clore(self.p, {"resultats": [{"id": "A", "resolu": True, "preuve": ""}]})
        self.assertTrue(pa.clore(self.p, v)["passages"][0]["utile"])

    def test_defaut_accepte_ne_bloque_plus(self):
        pa.defauts(self.p, [D("A", 1)]); pa.accepter(self.p, "A", "l'utilisateur garde l'image"); self.assertIsNone(pa.refus_rendu(self.p))

    def test_defauts_mal_ecrits_refuses(self):
        for d in (D("A", 99), D("A", 1, "grave"), {**D("A", 1), "correction": ""}):
            with self.assertRaises(pa.Refus): pa.defauts(self.p, [d])
        self.assertIsNone(pa.lire(self.p))

    def test_instants_dans_le_plan(self):
        for a, b in ((0, 1), (10, 22)):
            t = pa.instants({"debut": a, "fin": b}); self.assertTrue(a < t[0] and t[-1] < b and len(t) <= 9)

    def test_rendu_py_refuse(self):
        pa.defauts(self.p, [D("A", 1)]); ici = os.getcwd(); os.chdir(self.p / "3-montage")
        try:
            for profil in ("final", "brouillon"): self.assertEqual(rendu.main([profil]), 1)
        finally: os.chdir(ici)


if __name__ == "__main__":
    unittest.main()
