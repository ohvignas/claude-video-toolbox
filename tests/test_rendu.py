import pathlib, sys, tempfile, unittest
R = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
import rendu
import perf_lint as pl


class Rendu(unittest.TestCase):
    def test_flags_connus(self):
        aide = "  --quality <q>   draft|looks\n  -o, --output\n  --no-browser-gpu\n  --start <s>"
        self.assertEqual(rendu.flags_connus(aide), {"--quality", "--output", "--no-browser-gpu", "--start"})

    def test_filtrer_retire_flag_et_valeur(self):
        args = ["--quality", "draft", "--page-motion-blur", "off", "--docker", "--output", "x.mp4"]
        garde, retires = rendu.filtrer(args, {"--quality", "--output"})
        self.assertEqual(garde, ["--quality", "draft", "--output", "x.mp4"])
        self.assertEqual(retires, ["--page-motion-blur", "--docker"])

    def test_filtrer_sans_aide_garde_tout(self):
        a = ["--quality", "draft"]
        self.assertEqual(rendu.filtrer(a, set()), (a, []))

    def test_profils(self):
        a = rendu.construire("plan", {"start": 1, "end": 2.5, "out": "o.mp4"})
        self.assertEqual(a[-6:], ["--start", "1", "--end", "2.5", "--output", "o.mp4"])
        self.assertIn("draft", rendu.construire("brouillon", {"out": "o"}))
        f = rendu.construire("final", {"out": "o", "net": True})
        self.assertIn("444", f); self.assertIn("png", f)
        self.assertNotIn("444", rendu.construire("final", {"out": "o", "net": True, "gpu": True}))  # 4:4:4 refusé avec --gpu
        self.assertIn("hq", rendu.construire("master", {"out": "o"}))
        b = rendu.construire("batch", {"out": "r/{name}.mp4", "lignes": "l.json"})
        self.assertIn("--batch", b); self.assertIn("--strict-variables", b)

    def test_controles(self):
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d, "a.mp4"); f.write_bytes(b"x" * 10)
            ok = rendu.controles(f, "final", {"duree": 2.0, "fps": 30, "images": 60, "alpha": False})
            self.assertTrue(all(b for _, b, _ in ok))
            ko = rendu.controles(f, "final", {"duree": 2.0, "fps": 30, "images": 50, "alpha": False})
            self.assertFalse(all(b for _, b, _ in ko))
            ov = rendu.controles(f, "overlay", {"duree": 2.0, "fps": 30, "images": 60, "alpha": False})
            self.assertFalse(all(b for _, b, _ in ov))

    def test_main_erreurs(self):
        self.assertEqual(rendu.main(["plan"]), 2)
        self.assertEqual(rendu.main(["inconnu"]), 2)
        self.assertEqual(rendu.main(["batch"]), 2)


class PerfLint(unittest.TestCase):
    def codes(self, txt):
        return {c["code"] for c in pl.analyser_textes({pathlib.Path("index.html"): txt})}

    def test_propre(self):
        self.assertEqual(self.codes('<div data-no-timeline></div>'), set())
        self.assertEqual(self.codes('<script>window.__timelines={};gsap.to(a,{x:3,repeat:2})</script>'), set())

    def test_constats(self):
        c = self.codes("""<style>.a{filter:blur(40px)} .b{backdrop-filter:blur(2px)}
          @font-face{font-family:'Pop';font-weight:400;src:url(a)} @font-face{font-family:"Pop";font-weight:400;src:url(b)}
          @font-face{font-family:'Pop';font-weight:700;src:url(c)}</style>
          <video id=v></video><script>window.__timelines={};const t=Date.now();requestAnimationFrame(f);
          gsap.to(a,{left:30,repeat:-1}); myVideo.play();</script>""")
        self.assertTrue({"flou_lourd", "police_double", "horloge_murale", "raf", "repeat_infini",
                         "layout_anime", "video_pilotee"} <= c, c)

    def test_sans_timeline(self):
        self.assertIn("sans_timeline", self.codes("<div>rien</div>"))

    def test_three_play_pas_video(self):
        self.assertNotIn("video_pilotee", self.codes("<video></video><script>window.__timelines={};mixer.clipAction(a).play()</script>"))

    def test_backdrop_multiples(self):
        self.assertIn("backdrop_multiples", self.codes("data-no-timeline " + ".x{backdrop-filter:blur(1px)}" * 4))


class Lanceur(unittest.TestCase):
    """scripts/hf doit trouver plugin-cli.mjs dans les deux dispositions du plugin HyperFrames et prendre la plus récente."""
    def test_deux_dispositions(self):
        import os, subprocess, tempfile
        with tempfile.TemporaryDirectory() as home:
            base = pathlib.Path(home, ".claude/plugins/cache/hyperframes/hyperframes")
            for v, chemin in [("0.10.44", "skills/hyperframes/scripts"), ("0.10.9", "hyperframes/scripts"), ("0.10.80", "hyperframes/scripts")]:
                d = base / v / chemin; d.mkdir(parents=True)
                (d / "plugin-cli.mjs").write_text(f'console.log("{v}")')
            env = dict(os.environ, HOME=home, CODEX_HOME=str(pathlib.Path(home, ".codex")))
            out = subprocess.run(["bash", str(R / "scripts" / "hf")], env=env, capture_output=True, text=True).stdout.strip()
            self.assertEqual(out, "0.10.80")   # tri par version (0.10.80 > 0.10.9), pas par ordre alphabétique


if __name__ == "__main__":
    unittest.main()
