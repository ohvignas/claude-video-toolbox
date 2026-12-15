"""Aucune clé API ni secret dans les fichiers suivis par git (dépôt public)."""
import re, subprocess, unittest, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATTERNS = [
    r"sk-or-v1-[a-f0-9]{20}",            # OpenRouter
    r"sk-ant-[A-Za-z0-9_-]{20}",         # Anthropic
    r"sk-proj-[A-Za-z0-9_-]{20}",        # OpenAI
    r"sk_[a-f0-9]{40}",                  # ElevenLabs
    r"AIza[0-9A-Za-z_-]{35}",            # Google
    r"gh[pousr]_[A-Za-z0-9]{36}",        # GitHub
    r"hf_[A-Za-z0-9]{30}",               # Hugging Face
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
]


class NoSecrets(unittest.TestCase):
    def test_tracked_files_have_no_keys(self):
        files = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
        rx = re.compile("|".join(PATTERNS))
        hits = []
        for f in files:
            p = ROOT / f
            if not p.is_file() or p.stat().st_size > 5_000_000:
                continue
            try:
                txt = p.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                continue
            if rx.search(txt):
                hits.append(f)
        self.assertEqual(hits, [], "clé ou secret trouvé dans : " + ", ".join(hits))


if __name__ == "__main__":
    unittest.main()
