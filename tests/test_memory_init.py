"""Hook SessionStart : CLAUDE.md transmis en entier, sans dépasser la limite de Claude Code."""
import json, os, pathlib, subprocess, sys, tempfile, unittest

RACINE = pathlib.Path(__file__).resolve().parent.parent
LOGIQUE = (RACINE / "CLAUDE.md").read_text(encoding="utf-8")


def contexte(fichiers=None):
    with tempfile.TemporaryDirectory() as d:
        (pathlib.Path(d) / "venv").mkdir()  # évite de lancer setup.sh
        for nom, texte in (fichiers or {}).items():
            (pathlib.Path(d) / nom).write_text(texte, encoding="utf-8")
        r = subprocess.run([sys.executable, str(RACINE / "scripts" / "memory_init.py")], capture_output=True, text=True,
                           check=True, timeout=30, env={**os.environ, "VIDEO_TOOLBOX_HOME": d})
        return json.loads(r.stdout)["hookSpecificOutput"]["additionalContext"]


class MemoryInit(unittest.TestCase):
    def test_premier_lancement(self):
        self.assertIn(LOGIQUE, contexte())

    def test_memoire_courte_entiere(self):
        ctx = contexte({"MEMORY.md": "statut: rempli\nma mémoire", "models.md": "mes modèles"})
        self.assertIn(LOGIQUE, ctx)
        self.assertIn("ma mémoire", ctx)
        self.assertIn("mes modèles", ctx)
        self.assertNotIn("[coupé", ctx)

    def test_modeles_entiers_si_la_place_le_permet(self):
        ctx = contexte({"MEMORY.md": "statut: rempli\n" + "m" * 1400, "models.md": "# Modèles\n" + "c" * 1800 + "\n## Mes choix\nmon choix"})
        self.assertIn("c" * 1800, ctx)
        self.assertIn("mon choix", ctx)
        self.assertNotIn("[coupé", ctx)

    def test_choix_passes_gardes_si_on_coupe(self):
        ctx = contexte({"MEMORY.md": "statut: rempli\n" + "m" * 3000, "models.md": "# Modèles\n" + "c" * 5000 + "\n## Mes choix\nmon choix"})
        self.assertIn("mon choix", ctx)
        self.assertEqual(ctx.count("[coupé"), 2)
        self.assertLess(len(ctx), 10000)

    def test_memoire_longue_sous_la_limite(self):
        ctx = contexte({"MEMORY.md": "statut: rempli\n" + "x" * 20000, "models.md": "y" * 5000})
        self.assertIn(LOGIQUE, ctx)
        self.assertLess(len(ctx), 10000)
        self.assertEqual(ctx.count("[coupé"), 2)


if __name__ == "__main__":
    unittest.main()
