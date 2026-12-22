"""Chacun à sa place : circuit, commandes, agents, skills, scripts et textes disent la même chose. python3 -m unittest tests/test_coherence.py"""
import fnmatch, pathlib, re, sys, tempfile, unittest

R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import circuit  # noqa: E402

lire = lambda f: f.read_text(encoding="utf-8")
noms = lambda d, g: {p.stem for p in (R / d).glob(g) if not p.name.startswith("._")}
COMMANDES, AGENTS = noms("commands", "video-*.md"), noms("agents", "*.md")
SKILLS = {p.parent.name for p in (R / "skills").glob("*/SKILL.md")}
VENDUS = ("elevenlabs-", "gsap-", "blender-", "video-use", "eyes")   # skills tiers copiés tels quels
TEXTES = [R / f for f in ("CLAUDE.md", "AGENTS.md", "README.md")] + [p for d in ("commands", "agents", "skills") for p in (R / d).rglob("*.md") if not p.name.startswith("._") and not any(x.startswith(VENDUS) for x in p.relative_to(R).parts)]


class Coherence(unittest.TestCase):
    def test_chaque_commande_a_sa_place(self):
        self.assertEqual({c.strip("/") for _, c, *_ in circuit.ETAPES} | {c.strip("/") for c in circuit.AUTRES}, COMMANDES)

    def test_chaque_agent_a_sa_place(self):
        self.assertEqual({q for e in circuit.ETAPES for q in e[2].split(", ")} - {"constructeur"}, AGENTS)

    def test_les_skills_du_circuit_existent(self):
        for e in circuit.ETAPES:
            for s in e[3].split(", "):
                if not s.startswith("hyperframes:"): self.assertTrue(fnmatch.filter(SKILLS, s), s)

    def test_aucun_skill_perdu(self):
        routeur = lire(R / "skills/video-toolbox/SKILL.md") + " ".join(lire(p) for p in (R / "commands").glob("video-*.md")) + circuit.tableau()
        motifs = set(re.findall(r"[a-z0-9][a-z0-9-]*\*?", routeur))
        self.assertEqual([s for s in sorted(SKILLS) if not any(fnmatch.fnmatch(s, m) for m in motifs)], [])

    def test_le_tableau_est_le_meme_partout(self):
        for f in ("CLAUDE.md", "README.md"): self.assertIn(circuit.tableau(), lire(R / f), f"{f} : recopier la sortie de scripts/circuit.py")

    def test_commandes_citees_existent(self):
        for f in TEXTES:
            for c in re.findall(r"(?<![\w/.-])/(video-[a-z]{2,})(?![\w/-])", lire(f)): self.assertIn(c, COMMANDES, f"{f.name} cite /{c}")

    def test_scripts_cites_existent(self):
        tous = {p.name for p in R.rglob("*") if p.is_file()}
        for f in TEXTES:
            for s in re.findall(r"scripts/(?:run )?([a-z0-9_]+\.(?:py|mjs|sh))", lire(f)): self.assertIn(s, tous, f"{f.name} cite {s}")

    def test_readme_liste_toutes_les_commandes(self):
        t = lire(R / "README.md"); self.assertIn(f"Les {len(COMMANDES)} commandes", t)
        for c in COMMANDES: self.assertIn(f"| `/{c}` |", t)

    def test_logique_assez_courte_pour_etre_injectee(self):
        self.assertLess(len(lire(R / "CLAUDE.md")), 5228)   # memory_init.py : 8 500 caractères avec la mémoire de l'utilisateur

    def test_suite_avance_avec_le_projet(self):
        with tempfile.TemporaryDirectory() as t:
            p = pathlib.Path(t); m = p / "3-montage"; (m / "style").mkdir(parents=True); f = p / "PROJET.md"
            f.write_text("script: à valider\n## Brief\n<!-- vide -->\n## Horloge\n", encoding="utf-8"); self.assertEqual(circuit.suite(p), 0)
            f.write_text("script: à valider\n## Brief\n30 s, 16:9\n## Horloge\n", encoding="utf-8"); self.assertEqual(circuit.suite(p), 1)
            (m / "timing.json").write_text("{}"); self.assertEqual(circuit.suite(p), 1)   # le oui de l'utilisateur manque
            f.write_text("script: validé le 2026-01-01\n## Brief\n30 s\n", encoding="utf-8"); self.assertEqual(circuit.suite(p), 2)
            (m / "plans.json").write_text("{}"); self.assertEqual(circuit.suite(p), 2)


if __name__ == "__main__":
    unittest.main()
