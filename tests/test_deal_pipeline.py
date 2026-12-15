import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import sys

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import deal_pipeline as dp


class DealPipelineTests(unittest.TestCase):
    def test_price_and_discount_math(self):
        self.assertEqual(dp.parse_price("Rs. 2,399.00"), 2399)
        self.assertEqual(dp.parse_price("1,499"), 1499)
        self.assertEqual(dp.compute_discount_percent(2399, 1499), 38)
        self.assertEqual(dp.compute_discount_percent(2000, 2000), 0)
        self.assertEqual(dp.compute_discount_percent(2000, 2500), 0)

    def test_infer_category_word_boundaries(self):
        stylo = dp.BRAND_BY_SLUG["stylo"]
        self.assertEqual(dp.infer_category(stylo, "Red Plain Tights For Women PT500013"), "Women")
        eden = dp.BRAND_BY_SLUG["edenrobe"]
        self.assertEqual(dp.infer_category(eden, "Men Cotton Polo Shirt"), "Men")

    def test_official_brand_url_allowlist(self):
        self.assertTrue(dp.is_official_brand_url("https://www.limelight.pk/products/shirt", "limelight"))
        self.assertTrue(dp.is_official_brand_url("https://pk.sapphireonline.pk/products/kurta", "sapphire"))
        self.assertFalse(dp.is_official_brand_url("http://www.limelight.pk/products/shirt", "limelight"))
        self.assertFalse(dp.is_official_brand_url("https://fake-limelight-deals.xyz/shirt", "limelight"))
        self.assertFalse(dp.is_official_brand_url("https://www.khaadi.com/sale", "limelight"))

    def test_deterministic_verification_rejects_invalid_deals(self):
        valid = dp.DealCandidate(
            id="limelight-test",
            brand="Limelight",
            brand_slug="limelight",
            title="Khaddar Shirt",
            category="Women",
            original_price=3000,
            sale_price=1800,
            discount_percent=40,
            currency="PKR",
            url="https://www.limelight.pk/products/khaddar-shirt",
            image_url="https://cdn.shopify.com/test.jpg",
            source="shopify:sale",
            evidence="Live storefront JSON",
            in_stock=True,
        )
        ok, _ = dp.verify_deal_deterministic(valid, check_live_http=False)
        self.assertTrue(ok)

        bad_domain = dp.DealCandidate(**{**valid.__dict__, "url": "https://scam-deals.example/item"})
        ok, reason = dp.verify_deal_deterministic(bad_domain, check_live_http=False)
        self.assertFalse(ok)
        self.assertIn("allowlist", reason)

        bad_discount = dp.DealCandidate(**{**valid.__dict__, "discount_percent": 75})
        ok, reason = dp.verify_deal_deterministic(bad_discount, check_live_http=False)
        self.assertFalse(ok)
        self.assertIn("mismatch", reason)

        too_small = dp.DealCandidate(**{**valid.__dict__, "sale_price": 2900, "discount_percent": 3})
        ok, reason = dp.verify_deal_deterministic(too_small, check_live_http=False)
        self.assertFalse(ok)
        self.assertIn("outside allowed range", reason)

    def test_extract_json_payload_handles_fences(self):
        fenced = 'Here is the result:\n```json\n{"verdicts": [{"id": "a", "verified": true}]}\n```'
        parsed = dp.extract_json_payload(fenced)
        self.assertEqual(parsed["verdicts"][0]["id"], "a")

    def test_ai_verifier_filters_rejected_and_low_confidence(self):
        c1 = dp.DealCandidate(
            id="limelight-1",
            brand="Limelight",
            brand_slug="limelight",
            title="Khaddar Shirt",
            category="Women",
            original_price=3000,
            sale_price=1800,
            discount_percent=40,
            currency="PKR",
            url="https://www.limelight.pk/products/khaddar-shirt",
            image_url="https://cdn.shopify.com/a.jpg",
            source="shopify:sale",
            evidence="live",
        )
        c2 = dp.DealCandidate(**{**c1.__dict__, "id": "limelight-2", "title": "Suspicious Item"})

        fake_response = json.dumps({
            "verdicts": [
                {"id": "limelight-1", "verified": True, "confidence": 0.94, "reason": "Price & domain match"},
                {"id": "limelight-2", "verified": False, "confidence": 0.40, "reason": "Inconsistent offer"},
            ]
        })

        with mock.patch.object(dp, "call_gemini", return_value=(fake_response, "gemini-3.5-flash-lite")):
            approved, rejected = dp.verify_deals_with_ai([c1, c2], api_key="dummy-key")

        self.assertEqual(len(approved), 1)
        self.assertEqual(approved[0]["id"], "limelight-1")
        self.assertEqual(len(rejected), 1)
        self.assertEqual(rejected[0]["id"], "limelight-2")

    def test_deal_signature_ignores_timestamps(self):
        d1 = [{
            "id": "b1",
            "brand": "Limelight",
            "title": "Kurta",
            "category": "Women",
            "original_price": 2000,
            "sale_price": 1200,
            "discount_percent": 40,
            "url": "https://www.limelight.pk/products/kurta",
            "image_url": "https://cdn.shopify.com/k.jpg",
            "verified_at": "2026-12-15T10:00:00+00:00",
        }]
        d2 = [{**d1[0], "verified_at": "2026-12-15T18:00:00+00:00"}]
        self.assertEqual(dp.deal_signature(d1), dp.deal_signature(d2))

    def test_update_index_html_replaces_only_deals_block(self):
        with tempfile.TemporaryDirectory() as tmp:
            html_path = Path(tmp) / "index.html"
            html_path.write_text(
                "<nav>Dealora</nav>\n"
                '<section id="deals">\n'
                "<!-- DEALS_START -->\nold\n<!-- DEALS_END -->\n"
                "</section>\n"
                "<footer>End</footer>\n",
                encoding="utf-8",
            )
            deals = [{
                "brand": "Limelight",
                "title": "Printed Kurti",
                "category": "Women",
                "original_price": 2500,
                "sale_price": 1500,
                "discount_percent": 40,
                "url": "https://www.limelight.pk/products/printed-kurti",
                "image_url": "images/limelight-1.jpg",
            }]
            with mock.patch.object(dp, "INDEX_HTML_PATH", html_path):
                changed = dp.update_index_html(deals, "15 Dec 2026, 18:00 UTC")
                self.assertTrue(changed)
                text = html_path.read_text(encoding="utf-8")
                self.assertIn("<nav>Dealora</nav>", text)
                self.assertIn("<footer>End</footer>", text)
                self.assertIn("Printed Kurti", text)
                self.assertIn("40% OFF", text)
                # Running again with same data produces no diff
                changed_again = dp.update_index_html(deals, "15 Dec 2026, 18:00 UTC")
                self.assertFalse(changed_again)


if __name__ == "__main__":
    unittest.main()
