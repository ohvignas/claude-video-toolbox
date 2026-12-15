import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import fetch_video, inspire


class Inspire(unittest.TestCase):
    def test_slug(self):
        self.assertEqual(fetch_video.slug("Youtube-Big Buck Bunny 60fps 4K !"), "youtube-big-buck-bunny-60fps-4k")
        self.assertEqual(fetch_video.slug("???"), "reference")

    def test_url(self):
        for u in ["https://youtu.be/x", "http://instagram.com/reel/x", "HTTPS://x.com/a/status/1"]:
            self.assertTrue(fetch_video.is_url(u))
        self.assertFalse(fetch_video.is_url("/Users/x/film.mp4"))

    def test_schema_strict(self):
        def walk(s):
            if s.get("type") == "object":
                self.assertFalse(s["additionalProperties"])
                self.assertEqual(sorted(s["required"]), sorted(s["properties"]))
                for v in s["properties"].values():
                    walk(v)
            if s.get("type") == "array":
                walk(s["items"])
        walk(inspire.SCHEMA)

    def test_messages(self):
        import tempfile
        from PIL import Image
        d = tempfile.mkdtemp()
        v = os.path.join(d, "v.mp4"); open(v, "wb").write(b"\x00" * 10)
        s = os.path.join(d, "p.jpg"); Image.new("RGB", (8, 8)).save(s)
        m = inspire.messages(v, [s], {"plans": {"nombre": 3}}, "pub 20 s", None)
        c = m[1]["content"]
        self.assertIn("Référentiel métier", c[0]["text"])
        self.assertIn("pub 20 s", c[0]["text"])
        self.assertEqual(sum(1 for x in c if x["type"] == "video_url"), 1)
        self.assertEqual(sum(1 for x in c if x["type"] == "image_url"), 1)


if __name__ == "__main__":
    unittest.main()
