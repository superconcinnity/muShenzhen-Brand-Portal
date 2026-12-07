import tempfile
import unittest
from pathlib import Path
from PIL import Image
from poster.scripts.compose_image_windows import (
    build_circuit_signal,
    build_quiet_editorial,
    dark_ink_from_white,
    white_ink_from_black,
    white_unmatte,
)

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "poster/assets/source/herstory"

class ExtractionTests(unittest.TestCase):
    def test_white_unmatte_preserves_real_midtone_interior(self):
        with Image.open(SOURCE / "herstory-gradient-mark.jpg") as source:
            self.assertEqual(source.getpixel((250, 400)), (232, 90, 106))
            result = white_unmatte(source.crop((192, 198, 974, 1103)))
        self.assertEqual(result.getpixel((58, 202)), (232, 90, 106, 255))

    def test_white_unmatte_recovers_antialiased_edge_color(self):
        source = Image.new("RGB", (15, 15), "white")
        source.paste((244, 172, 180), (3, 3, 12, 12))
        source.paste((232, 90, 106), (4, 4, 11, 11))
        source.putpixel((0, 0), (251, 252, 250))
        result = white_unmatte(source)
        for actual, expected in zip(result.getpixel((3, 7)), (232, 90, 106, 128)):
            self.assertLessEqual(abs(actual - expected), 1)
        self.assertEqual(result.getpixel((7, 7)), (232, 90, 106, 255))
        self.assertEqual(result.getpixel((0, 0))[3], 0)

    def test_white_unmatte_removes_real_jpeg_corner_fringe(self):
        with Image.open(SOURCE / "herstory-gradient-mark.jpg") as source:
            self.assertEqual(source.getpixel((971, 1093)), (251, 255, 236))
            result = white_unmatte(source.crop((192, 198, 974, 1103)))
        self.assertEqual(result.getpixel((779, 895))[3], 0)

    def test_white_unmatte_removes_white_and_keeps_saturated_color(self):
        source = Image.new("RGB", (2, 1), "white")
        source.putpixel((1, 0), (255, 210, 0))
        result = white_unmatte(source)
        self.assertEqual(result.getpixel((0, 0))[3], 0)
        self.assertGreater(result.getpixel((1, 0))[3], 240)

    def test_lockup_masks_preserve_expected_ink(self):
        white_on_black = Image.new("RGB", (2, 1), "black")
        white_on_black.putpixel((1, 0), (255, 255, 255))
        black_on_white = Image.new("RGB", (2, 1), "white")
        black_on_white.putpixel((1, 0), (0, 0, 0))
        self.assertEqual(white_ink_from_black(white_on_black).getpixel((1, 0)), (255, 255, 255, 255))
        self.assertEqual(dark_ink_from_white(black_on_white).getpixel((1, 0)), (33, 33, 33, 255))

    def test_real_composites_are_exact_rgb_windows(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            a = build_circuit_signal(
                SOURCE / "herstory-gradient-mark.jpg",
                SOURCE / "herstory-white-lockup.jpg",
                ROOT / "templates/sola-covers/assets/art/intelligence.png",
                ROOT / "templates/sola-covers/assets/fonts/ChakraPetch-Bold.ttf",
                out / "a.png",
            )
            c = build_quiet_editorial(
                SOURCE / "herstory-gradient-mark.jpg",
                SOURCE / "herstory-black-lockup.jpg",
                ROOT / "templates/sola-covers/assets/fonts/ChakraPetch-Bold.ttf",
                out / "c.png",
            )
            self.assertEqual((a.size, a.mode), ((1080, 478), "RGB"))
            self.assertEqual((c.size, c.mode), ((1080, 478), "RGB"))
            self.assertEqual(c.getpixel((0, 0)), (250, 250, 237))
            self.assertTrue((out / "a.png").is_file())
            self.assertTrue((out / "c.png").is_file())

if __name__ == "__main__":
    unittest.main()
