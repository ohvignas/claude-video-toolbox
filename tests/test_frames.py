"""Tests de frames.py (stdlib unittest) : python3 -m unittest tests/test_frames.py"""
import json, os, shutil, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "..", "scripts", "frames.py")
PY = os.path.expanduser("~/.video-toolbox/venv/bin/python")
PY = PY if os.path.exists(PY) else sys.executable


@unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg absent")
class FramesTest(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        self.mp4 = os.path.join(self.d, "t.mp4")
        # 2 s à 30 i/s : 60 images ; un flash blanc d'une image à la frame 30
        subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=30:duration=2",
                        "-vf", "drawbox=enable='eq(n,30)':x=0:y=0:w=iw:h=ih:color=white:t=fill",
                        "-pix_fmt", "yuv420p", self.mp4], check=True)

    def tearDown(self):
        shutil.rmtree(self.d)

    def run_frames(self, *args):
        out = os.path.join(self.d, "rev")
        r = subprocess.run([PY, SCRIPT, self.mp4, "--out", out, *args], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        return out, json.load(open(os.path.join(out, "frames.json")))

    def test_every_frame_is_on_a_sheet(self):
        out, j = self.run_frames("--per-sheet", "24")
        self.assertEqual(j["frames"], 60)
        self.assertEqual(len(j["sheets"]), 3)                       # 24 + 24 + 12
        self.assertEqual(j["sheets"][0]["first"], 0); self.assertEqual(j["sheets"][-1]["last"], 59)
        covered = sum(s["last"] - s["first"] + 1 for s in j["sheets"])
        self.assertEqual(covered, 60)
        for s in j["sheets"]:
            self.assertTrue(os.path.exists(os.path.join(out, s["file"])))

    def test_flash_frame_is_flagged(self):
        _, j = self.run_frames()
        flagged = {s["frame"] for s in j["spikes"]}
        self.assertTrue({30, 31} & flagged, j["spikes"])

    def test_keyframes_full_resolution(self):
        out, j = self.run_frames("--key-every", "1")
        self.assertEqual(len(j["keyframes"]), 2)                    # t=0 et t=1
        from PIL import Image
        w, h = Image.open(os.path.join(out, j["keyframes"][0]["file"])).size
        self.assertEqual((w, h), (320, 180))


if __name__ == "__main__":
    unittest.main()
