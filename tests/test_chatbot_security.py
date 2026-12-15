import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class ChatbotSecurityAndMarkupTests(unittest.TestCase):
    def test_no_api_key_in_public_files(self):
        # Scan all files outside private/ and .git/ for Gemini API key patterns
        key_pattern = re.compile(r"(AQ\.Ab8RN[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35})")
        for path in ROOT.rglob("*"):
            if not path.is_file():
                continue
            rel = path.relative_to(ROOT).as_posix()
            if rel.startswith("private/") or rel.startswith(".git/") or "__pycache__/" in rel:
                continue
            content = path.read_text(encoding="utf-8", errors="ignore")
            self.assertIsNone(
                key_pattern.search(content),
                f"API key pattern must not appear in public file: {rel}",
            )

    def test_frontend_calls_proxy_only_and_has_chat_ui(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        js = (ROOT / "script.js").read_text(encoding="utf-8")
        self.assertIn('id="chat-fab"', html)
        self.assertIn('id="chat-panel"', html)
        self.assertNotIn("generativelanguage.googleapis.com", js)
        self.assertIn("CHAT_PROXY_URL", js)

    def test_worker_uses_gemini_3_and_env_secret(self):
        worker_js = (ROOT / "cloudflare-worker" / "src" / "index.js").read_text(encoding="utf-8")
        wrangler = (ROOT / "cloudflare-worker" / "wrangler.toml").read_text(encoding="utf-8")
        self.assertIn("gemini-3.5-flash", worker_js)
        self.assertIn("env.GEMINI_API_KEY", worker_js)
        self.assertNotIn("AQ.", wrangler)
        self.assertNotIn("GEMINI_API_KEY =", wrangler)


if __name__ == "__main__":
    unittest.main()
