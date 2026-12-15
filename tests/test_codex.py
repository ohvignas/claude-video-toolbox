"""Plugin Codex : même version que Claude Code, une commande = un skill, chemins qui existent."""
import json, pathlib, sys, unittest
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import codex_skills


class Codex(unittest.TestCase):
    def test_version_unique(self):
        lire = lambda p: json.loads((R / p).read_text(encoding="utf-8"))
        v = lire(".claude-plugin/plugin.json")["version"]
        self.assertEqual(v, lire(".codex-plugin/plugin.json")["version"])
        self.assertEqual(v, lire(".claude-plugin/marketplace.json")["plugins"][0]["version"])

    def test_chemins_du_manifeste(self):
        m = json.loads((R / ".codex-plugin/plugin.json").read_text(encoding="utf-8"))
        for p in [*m["skills"], m["mcpServers"], m["hooks"], m["interface"]["logo"], m["interface"]["composerIcon"]]:
            self.assertTrue((R / p).exists(), p)

    def test_skills_a_jour(self):
        ecrits = {p.parent.name: p.read_text(encoding="utf-8") for p in (R / "codex-skills").glob("*/SKILL.md")}
        self.assertEqual(ecrits, codex_skills.skills(), "relancer : python3 scripts/codex_skills.py")


if __name__ == "__main__":
    unittest.main()
