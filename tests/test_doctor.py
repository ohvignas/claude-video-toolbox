import json, os, pathlib, subprocess, sys, unittest
from unittest import mock
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import doctor


class Doctor(unittest.TestCase):
    def test_prerequis_a_jour(self):
        self.assertEqual((R / "PREREQUIS.md").read_text(encoding="utf-8"), doctor.md(), "relancer : scripts/run doctor.py --md > PREREQUIS.md")

    def test_chaque_systeme_a_sa_commande(self):
        for o in doctor.DEP["outils"]:
            for s in doctor.DEP["systemes"]:
                self.assertTrue(o.get(s), f"{o['id']} sans commande {s}")

    def test_version_minimum(self):
        o = next(o for o in doctor.DEP["outils"] if o["id"] == "node")
        with mock.patch.object(doctor.shutil, "which", return_value="/x/node"):
            for v, attendu in (("v22.18.0", False), ("v22.19.0", True), ("v24.1.0", True), ("", False)):
                with mock.patch.object(doctor, "sortie", return_value=v):
                    self.assertEqual(doctor.outil(o, "mac")["ok"], attendu, v)

    def test_blender_hors_du_path(self):
        """Blender dans Applications (sans commande « blender ») est trouvé ; absent partout, il est signalé."""
        o = next(o for o in doctor.DEP["outils"] if o["id"] == "blender")
        with mock.patch.object(doctor.shutil, "which", return_value=None):
            with mock.patch.dict(os.environ, {"BLENDER_EXE": sys.executable}):
                r = doctor.outil(o, "mac")
                self.assertTrue(r["ok"]); self.assertEqual(r["detail"], sys.executable)
            with mock.patch.object(doctor, "blender", return_value=None):
                r = doctor.outil(o, "mac")
                self.assertFalse(r["ok"]); self.assertIn("absent", r["detail"])

    def test_comptes(self):
        txt = ("plugin:video-toolbox:openrouter: https://mcp.openrouter.ai/mcp (HTTP) - ! Needs authentication\n"
               "claude.ai HeyGen: https://mcp.heygen.com/mcp (HTTP) - ✔ Connected\n"
               "treg: https://treg.to/mcp/ (HTTP) - ✔ Connected\n")
        with mock.patch.object(doctor, "sortie", return_value=txt):
            c = {x["id"]: x["connecte"] for x in doctor.comptes()}
        self.assertEqual(c, {"openrouter": False, "elevenlabs": False, "heygen": True, "treg": True, "higgsfield": False})

    def test_json_sans_valeur_de_cle(self):
        with mock.patch.dict(os.environ, {"HF_KEY": "valeur-secrete"}):
            self.assertNotIn("valeur-secrete", json.dumps(doctor.cles()))

    def test_marche_avant_installation(self):
        """Un dossier utilisateur vide : le diagnostic répond « installer » au lieu de planter."""
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            env = {**os.environ, "HOME": d, "USERPROFILE": d, "VIDEO_TOOLBOX_HOME": d + "/vt", "PATH": "/usr/bin:/bin"}
            r = subprocess.run([sys.executable, "-S", str(R / "scripts" / "doctor.py"), "--json"], capture_output=True, text=True, env=env)
            self.assertEqual(r.returncode, 0, r.stderr)
            e = json.loads(r.stdout)
            self.assertEqual(e["etape"], "installer"); self.assertFalse(e["memoire"]); self.assertFalse(e["pret"])


if __name__ == "__main__":
    unittest.main()
