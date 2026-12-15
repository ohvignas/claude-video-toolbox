"""moteur_ia.py : choix du moteur, préparation pour Codex, contrôle du son témoin. Aucun appel réseau."""
import contextlib, io, json, os, subprocess, sys, tempfile, unittest
from unittest import mock
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import gemini_review as g, moteur_ia as ia
from test_gemini_review import fake

SANS_CODEX = {k: v for k, v in os.environ.items() if not k.startswith("CODEX")}


def film(d, son=True):
    v = os.path.join(d, "v.mp4")
    a = ["-f", "lavfi", "-i", "sine=d=2", "-shortest"] if son else []
    subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=160x90:d=2", *a, v], check=True)
    s = os.path.join(d, "s.jpg")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=64x64", "-frames:v", "1", s], check=True)
    return v, s


class Choix(unittest.TestCase):
    def choisir(self, env, exe, cle):
        with mock.patch.dict(os.environ, env, clear=True), mock.patch.object(ia, "codex_bin", return_value=exe):
            return ia.choisir("auto", lambda: cle)

    def test_auto(self):
        self.assertEqual(self.choisir({**SANS_CODEX, "CODEX_THREAD_ID": "x"}, "/c", "k"), ("natif", None))
        self.assertEqual(self.choisir(SANS_CODEX, "/c", "k"), ("codex", "/c"))
        self.assertEqual(self.choisir(SANS_CODEX, None, "k"), ("gemini", None))
        with self.assertRaises(SystemExit):
            self.choisir(SANS_CODEX, None, None)

    def test_codex_sans_audio_refuse(self):
        def r(mod):
            return mock.Mock(returncode=0, stdout=json.dumps({"models": [{"slug": ia.MODELE_CODEX, "input_modalities": mod}]}))
        with mock.patch.object(ia.subprocess, "run", return_value=r(["text", "image"])):
            self.assertFalse(ia._codex_entend("codex"))
        with mock.patch.object(ia.subprocess, "run", return_value=r(["text", "image", "audio"])):
            self.assertTrue(ia._codex_entend("codex"))


class Natif(unittest.TestCase):
    def test_prepare_puis_termine(self):
        with tempfile.TemporaryDirectory() as out:
            v, s = film(out); n = os.path.join(out, "natif")
            with contextlib.redirect_stdout(io.StringIO()):
                ia.preparer_natif(v, [s, s], "Consigne", g.SCHEMA, n, "gemini_review.py", out)
            self.assertEqual(sorted(os.listdir(os.path.join(n, "son"))), ["extrait_00000s.mp3", "temoin.mp3"])
            self.assertEqual(len(os.listdir(os.path.join(n, "planches"))), 2)
            bips = json.load(open(os.path.join(n, "temoin.json")))["bips"]
            self.assertNotIn(str(bips) + " bips", open(os.path.join(n, "consigne.md"), encoding="utf-8").read())
            json.dump({"video": "v.mp4", "planches": 2, "cible": 8, "prix": 500}, open(os.path.join(n, "parametres.json"), "w"))
            for rep, attendu in ((bips, True), (-1, False)):
                json.dump({"bips_temoin": rep, "resultat": fake(9)}, open(os.path.join(n, "resultat.json"), "w"))
                with mock.patch.object(sys, "argv", ["x", "--terminer", out]), contextlib.redirect_stdout(io.StringIO()):
                    g.main()
                r = json.load(open(os.path.join(out, "review.json")))
                self.assertEqual(r["meta"]["son_entendu"], attendu); self.assertEqual(r["resultat"]["globale"], 9)
            self.assertIn("ATTENTION", open(os.path.join(out, "review.md"), encoding="utf-8").read())

    def test_codex_film_long_et_delai(self):
        """80 planches : 40 jointes au plus ; un délai dépassé donne une phrase claire, sans bascule payante."""
        with tempfile.TemporaryDirectory() as d:
            v, s = film(d); vu, vrai = [], subprocess.run
            def faux(cmd, **k):
                if cmd[0] != "codex":
                    return vrai(cmd, **k)
                vu.append(cmd); raise subprocess.TimeoutExpired(cmd, 1)
            with mock.patch.object(ia.subprocess, "run", faux), self.assertRaises(SystemExit) as e:
                ia.analyser_codex("codex", v, [s] * 80, "c", g.SCHEMA)
            self.assertEqual(vu[0].count("-i"), ia.PLANCHES_JOINTES)
            self.assertIn("--moteur gemini", str(e.exception))

    def test_film_muet(self):
        with tempfile.TemporaryDirectory() as d:
            v, s = film(d, son=False)
            self.assertIsNone(ia.preparer(v, [s], "c", g.SCHEMA, os.path.join(d, "n")))
            self.assertEqual(os.listdir(os.path.join(d, "n", "son")), [])


if __name__ == "__main__":
    unittest.main()
