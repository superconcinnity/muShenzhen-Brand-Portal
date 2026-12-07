import json
import unittest
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
EVENTS = ROOT / "poster/events"
EXPECTED_COMMON = {
    "theme": "intelligence",
    "full_title": "AI 硬件手作课：亲手做一个「门外安全哨兵」 / AI Hardware Craft for Total Beginners",
    "title_en": ["AI HARDWARE CRAFT", "FOR TOTAL BEGINNERS"],
    "title_zh": "AI 硬件手作课：门外安全哨兵",
    "session": "HERSTORY · TAKE-HOME KIT INCLUDED",
    "start": "2026-12-16T16:00:00+08:00",
    "end": "2026-12-16T18:00:00+08:00",
    "image_fit": "slice",
}

class EventConfigTests(unittest.TestCase):
    def load(self, name):
        return json.loads((EVENTS / name).read_text(encoding="utf-8"))

    def test_individual_records_share_canonical_fields(self):
        a = self.load("herstory-ai-hardware-circuit-signal.json")
        c = self.load("herstory-ai-hardware-quiet-editorial.json")
        for field, expected in EXPECTED_COMMON.items():
            self.assertEqual(a[field], expected)
            self.assertEqual(c[field], expected)
        self.assertNotIn("ceremony", a)
        self.assertNotIn("ceremony", c)

    def test_images_resolve_relative_to_event_directory(self):
        for name in ("herstory-ai-hardware-circuit-signal.json", "herstory-ai-hardware-quiet-editorial.json"):
            record = self.load(name)
            image = (EVENTS / record["image"]).resolve()
            self.assertTrue(image.is_file())
            with Image.open(image) as composed:
                self.assertEqual(composed.size, (1080, 478))

    def test_batch_matches_individual_records(self):
        expected = [
            self.load("herstory-ai-hardware-circuit-signal.json"),
            self.load("herstory-ai-hardware-quiet-editorial.json"),
        ]
        self.assertEqual(self.load("events.json"), expected)

if __name__ == "__main__":
    unittest.main()
