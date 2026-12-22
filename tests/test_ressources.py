"""Ressources livrées avec une vidéo de formation. python3 -m unittest tests/test_ressources.py"""
import pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import ressources as r  # noqa: E402

SRT = "1\n00:00:00,050 --> 00:00:01,000\nBonjour.\n\n2\n00:01:02,500 --> 00:01:04,000\nDeux lignes\n& un signe.\n"


class Ressources(unittest.TestCase):
    def test_srt(self): self.assertEqual(r.lire_srt(SRT), [(0.05, "Bonjour."), (62.5, "Deux lignes & un signe.")])

    def test_transcription_par_chapitre(self):
        p = r.transcription(SRT, "Titre", [{"t": 60, "titre": "Suite"}, {"t": 0, "titre": "Début"}])
        self.assertLess(p.index("Bonjour."), p.index("Suite")); self.assertIn("1:00", p); self.assertIn("&amp; un signe", p)

    def test_aucun_mot_perdu(self):
        with self.assertRaises(ValueError): r.transcription(SRT, "T", [{"t": 5, "titre": "Trop tard"}])

    def test_manquants(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(len(r.manquants(d)), len(r.ATTENDU))
            for n in r.ATTENDU: (pathlib.Path(d) / n).write_text("x")
            self.assertEqual(r.manquants(d), [])


if __name__ == "__main__":
    unittest.main()
