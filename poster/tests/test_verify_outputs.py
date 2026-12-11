import base64
import contextlib
import io
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image
from poster.scripts.verify_outputs import validate_png, validate_svg, verify_output

TITLE = 'AI 硬件手作课：亲手做一个「门外安全哨兵」 / AI Hardware Craft for Total Beginners'
TEXT = {
    'program': 'W03 / AI',
    'program-zh': 'AI 周',
    'session': 'HERSTORY · TAKE-HOME KIT INCLUDED',
    'title-en-1': 'AI HARDWARE CRAFT',
    'title-en-2': 'FOR TOTAL BEGINNERS',
    'title-zh': 'AI 硬件手作课：门外安全哨兵',
    'date': '12.16',
    'weekday': 'WED',
    'time': '16:00–18:00',
}
KEYS = ('herstory-ai-hardware-circuit-signal', 'herstory-ai-hardware-quiet-editorial')
SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/verify_outputs.py'


class OutputVerificationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.png = self.root / 'valid.png'
        Image.new('RGB', (1080, 1080), 'white').save(self.png)
        self.svg = self.root / 'valid.svg'
        self.tree = ET.Element('svg', xmlns='http://www.w3.org/2000/svg',
                               width='1080', height='1080', viewBox='0 0 1080 1080')
        ET.SubElement(self.tree, 'title').text = TITLE
        for identifier, value in TEXT.items():
            ET.SubElement(self.tree, 'text', id=identifier).text = value
        embedded = io.BytesIO()
        Image.new('RGB', (1080, 478), 'white').save(embedded, format='PNG')
        ET.SubElement(self.tree, 'image', href='data:image/png;base64,' +
                      base64.b64encode(embedded.getvalue()).decode())
        self.write_svg()

    def write_svg(self):
        ET.ElementTree(self.tree).write(self.svg, encoding='utf-8', xml_declaration=True)

    def test_rejects_small_png(self):
        small_png = self.root / 'small.png'
        Image.new('RGB', (100, 100)).save(small_png)
        self.assertIn('expected 1080x1080', validate_png(small_png)[0])

    def test_accepts_valid_png(self):
        self.assertEqual(validate_png(self.png), [])

    def test_reports_missing_and_invalid_png(self):
        self.assertTrue(validate_png(self.root / 'missing.png'))
        self.png.write_text('not an image')
        self.assertTrue(validate_png(self.png))

    def test_rejects_non_png_even_with_png_extension(self):
        Image.new('RGB', (1080, 1080)).save(self.png, format='JPEG')
        self.assertIn('PNG', ' '.join(validate_png(self.png)))

    def test_accepts_valid_svg(self):
        self.assertEqual(validate_svg(self.svg), [])

    def test_reports_missing_second_title(self):
        self.tree.remove(self.tree.find("text[@id='title-en-2']"))
        self.write_svg()
        self.assertIn('title-en-2', ' '.join(validate_svg(self.svg)))

    def test_rejects_incorrect_or_duplicate_text(self):
        self.tree.find("text[@id='date']").text = '12.17'
        ET.SubElement(self.tree, 'text', id='weekday').text = 'WED'
        self.write_svg()
        errors = ' '.join(validate_svg(self.svg))
        self.assertIn('date', errors)
        self.assertIn('weekday', errors)

    def test_rejects_incorrect_svg_geometry_and_title(self):
        self.tree.set('width', '100')
        self.tree.set('height', '100')
        self.tree.set('viewBox', '0 0 100 100')
        self.tree.find('title').text = 'Wrong event'
        self.write_svg()
        errors = ' '.join(validate_svg(self.svg))
        for field in ('width', 'height', 'viewBox', 'title'):
            self.assertIn(field, errors)

    def test_requires_embedded_png_image(self):
        self.tree.find('image').set('href', 'external.png')
        self.write_svg()
        self.assertIn('data:image/png;base64', ' '.join(validate_svg(self.svg)))

    def test_accepts_xlink_embedded_png(self):
        image = self.tree.find('image')
        image.set('{http://www.w3.org/1999/xlink}href', image.attrib.pop('href'))
        self.write_svg()
        self.assertEqual(validate_svg(self.svg), [])

    def test_rejects_malformed_embedded_base64(self):
        image = self.tree.find('image')
        image.set('href', image.get('href') + '!')
        self.write_svg()
        self.assertIn('Base64', ' '.join(validate_svg(self.svg)))

    def test_rejects_non_image_embedded_bytes(self):
        self.tree.find('image').set('href', 'data:image/png;base64,' +
                                   base64.b64encode(b'not a PNG').decode())
        self.write_svg()
        self.assertIn('PNG', ' '.join(validate_svg(self.svg)))

    def test_rejects_embedded_jpeg_labeled_as_png(self):
        embedded = io.BytesIO()
        Image.new('RGB', (1080, 478)).save(embedded, format='JPEG')
        self.tree.find('image').set('href', 'data:image/png;base64,' +
                                   base64.b64encode(embedded.getvalue()).decode())
        self.write_svg()
        self.assertIn('expected PNG', ' '.join(validate_svg(self.svg)))

    def test_rejects_wrong_embedded_png_dimensions(self):
        self.tree.find('image').set('href', 'data:image/png;base64,' +
                                   base64.b64encode(self.png.read_bytes()).decode())
        self.write_svg()
        self.assertIn('expected 1080x478', ' '.join(validate_svg(self.svg)))

    def test_rejects_corrupt_embedded_png(self):
        image = self.tree.find('image')
        payload = bytearray(base64.b64decode(image.get('href').split(',')[1]))
        idat = payload.index(b'IDAT')
        size = int.from_bytes(payload[idat - 4:idat], 'big')
        payload[idat + 4 + size] ^= 1  # Header opens, but PNG verification must fail.
        image.set('href', 'data:image/png;base64,' + base64.b64encode(payload).decode())
        self.write_svg()
        self.assertIn('PNG', ' '.join(validate_svg(self.svg)))

    def test_reports_missing_and_malformed_svg(self):
        self.assertTrue(validate_svg(self.root / 'missing.svg'))
        self.svg.write_text('<svg>')
        self.assertTrue(validate_svg(self.svg))

    def test_verifies_both_pairs(self):
        (self.root / 'PNG').mkdir()
        (self.root / 'SVG').mkdir()
        for key in KEYS:
            (self.root / 'PNG' / f'{key}.png').write_bytes(self.png.read_bytes())
            (self.root / 'SVG' / f'{key}.svg').write_bytes(self.svg.read_bytes())
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertIsNone(verify_output(self.root, KEYS))
        self.assertEqual(output.getvalue(), 'PASS: 2 verified PNG/SVG pairs\n')

    def test_cli_aggregates_missing_files_and_exits_nonzero(self):
        result = subprocess.run([sys.executable, str(SCRIPT), '--output', str(self.root)],
                                capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        lines = result.stderr.strip().splitlines()
        self.assertEqual(len(lines), 4)
        for key in KEYS:
            self.assertIn(f'{key}.png', result.stderr)
            self.assertIn(f'{key}.svg', result.stderr)
        self.assertNotIn('PASS', result.stdout)


if __name__ == '__main__':
    unittest.main()
