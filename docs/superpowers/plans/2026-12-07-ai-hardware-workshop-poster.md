# HerStory AI Hardware Workshop Covers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** Produce two directly comparable, production-quality 1080 × 1080 Sola covers—A “Circuit Signal” and C “Quiet Editorial”—with editable SVGs, source JSON, composed image-window assets, and verified PNG exports.

**Architecture:** Vendor the official templates/sola-covers renderer unchanged, then use one focused Pillow/NumPy composition module to turn the supplied HerStory JPEGs into two exact 1080 × 478 image-window PNGs. Two event JSON records feed the same upstream renderer, and a separate verifier checks both PNG/SVG pairs before an equal-size comparison image is created.

**Tech Stack:** Python 3.9.6, Pillow 11.3.0, NumPy 2.0.2, standard-library unittest, HarfBuzz hb-view 14.5.1, librsvg rsvg-convert, XML ElementTree, official muShenzhen Social Layer V3 assets.

**Spec:** docs/superpowers/specs/2026-12-07-ai-hardware-workshop-poster-design.md

## Global Constraints

- Canvas is exactly 1080 × 1080; the custom image window is exactly 1080 × 478 at y=82.
- Use theme intelligence, labels W03 / AI and AI 周, panel #E6A0E6, ink #212121, and accent #DFFF2F.
- Full title is exactly: AI 硬件手作课：亲手做一个「门外安全哨兵」 / AI Hardware Craft for Total Beginners
- Display titles are exactly: AI HARDWARE CRAFT; FOR TOTAL BEGINNERS; AI 硬件手作课：门外安全哨兵
- Session is exactly: HERSTORY · TAKE-HOME KIT INCLUDED
- Time is exactly 2026-12-16T16:00:00+08:00 through 2026-12-16T18:00:00+08:00.
- Keep supplied HerStory logo/wordmark geometry; do not redraw, retype, or generate it.
- Both variants use identical copy, master layout, typography, and render tool versions; only the image-window composition differs.
- Embed a visible Visual assets by mushenzhen credit in each composed image window.
- Deliver two PNGs, two editable SVGs, two individual event JSON files, both composed window PNGs, and source/credit documentation.
- Do not add venue, address, speakers, agenda, QR code, or descriptive paragraphs to the cover.

---

## File Map

~~~text
templates/sola-covers/                         # Unmodified official upstream renderer and assets
poster/
  README.md                                    # Reproduction and delivery instructions
  credits.txt                                  # HerStory source and mushenzhen attribution
  assets/
    source/herstory/
      herstory-gradient-mark.jpg
      herstory-white-lockup.jpg
      herstory-black-lockup.jpg
    composed/
      circuit-signal.png
      quiet-editorial.png
  events/
    herstory-ai-hardware-circuit-signal.json
    herstory-ai-hardware-quiet-editorial.json
    events.json                                # Batch input containing the same two records
  scripts/
    compose_image_windows.py
    verify_outputs.py
    make_comparison.py
  tests/
    test_composition.py
    test_event_configs.py
    test_verify_outputs.py
  output/
    PNG/
      herstory-ai-hardware-circuit-signal.png
      herstory-ai-hardware-quiet-editorial.png
    SVG/
      herstory-ai-hardware-circuit-signal.svg
      herstory-ai-hardware-quiet-editorial.svg
    comparison.png
~~~

---

### Task 1: Install the Native Export Backend and Vendor the Official Cover Renderer

**Files:**
- Create: templates/sola-covers/** from the official repository without modification
- Verify: templates/sola-covers/render.py
- Verify: templates/sola-covers/assets/art/intelligence.png
- Verify: templates/sola-covers/assets/fonts/ChakraPetch-Bold.ttf
- Verify: templates/sola-covers/assets/fonts/IBMPlexSansSC-SemiBold.otf

**Interfaces:**
- Consumes: https://github.com/superconcinnity/muShenzhen-Brand-Portal
- Produces: python3 templates/sola-covers/render.py CONFIG --out OUTPUT, plus the exact AI art and fonts used by later tasks

- [ ] **Step 0: Quarantine the incomplete archive snapshot from discovery**

An earlier full-archive transfer stopped partway through extraction. Move only those known untracked discovery files to a recoverable temporary folder, leaving .git, docs, and the committed specification untouched:

~~~bash
mkdir -p /private/tmp/ai-hardware-workshop-partial-snapshot
mv .github .gitignore .nojekyll AGENT-GUIDE.md AGENTS.md BRAND-STORY.md GUIDE.md README.md assets.json assets brand.json colors.json examples index.html render-poster.cjs rules.json templates /private/tmp/ai-hardware-workshop-partial-snapshot/
~~~

Keep USAGE.md in the project because the vendored Sola README links to it. Expected: git status shows only USAGE.md as an untracked file. The moved snapshot remains recoverable under /private/tmp.

- [ ] **Step 1: Confirm the current backend state**

Run:

~~~bash
python3 --version
python3 -c 'import PIL, numpy; print(PIL.__version__, numpy.__version__)'
command -v hb-view
command -v rsvg-convert
~~~

Expected: Python 3.9.6, Pillow 11.3.0, NumPy 2.0.2, /opt/homebrew/bin/hb-view; rsvg-convert is initially absent.

- [ ] **Step 2: Install the missing native SVG rasterizer**

Run:

~~~bash
brew install librsvg
rsvg-convert --version
~~~

Expected: installation succeeds and rsvg-convert prints a librsvg version. This is the only additional runtime dependency.

- [ ] **Step 3: Fetch only the official Sola cover directory**

Run:

~~~bash
SOLA_TEMPLATE_TMP=$(mktemp -d /private/tmp/mushenzhen-sola.XXXXXX)
git clone --depth 1 --filter=blob:none --sparse https://github.com/superconcinnity/muShenzhen-Brand-Portal.git "$SOLA_TEMPLATE_TMP"
git -C "$SOLA_TEMPLATE_TMP" sparse-checkout set templates/sola-covers
mkdir -p templates
cp -R "$SOLA_TEMPLATE_TMP/templates/sola-covers" templates/
~~~

Expected: templates/sola-covers contains render.py, themes.json, assets/wordmark.svg, assets/art/intelligence.png, both required fonts, their OFL notices, and upstream examples.

- [ ] **Step 4: Verify the vendored tree and AI theme data**

Run:

~~~bash
python3 -c 'from pathlib import Path; import json; root=Path("templates/sola-covers"); required=["render.py","themes.json","assets/wordmark.svg","assets/art/intelligence.png","assets/fonts/ChakraPetch-Bold.ttf","assets/fonts/IBMPlexSansSC-SemiBold.otf"]; assert all((root/p).is_file() for p in required); theme=json.loads((root/"themes.json").read_text())["intelligence"]; assert theme=={"english":"W03 / AI","chinese":"AI 周","panel":"#E6A0E6","ink":"#212121","picture":"assets/art/intelligence.png"}; print("PASS: official AI cover assets")'
~~~

Expected: PASS: official AI cover assets

- [ ] **Step 5: Smoke-test the unchanged upstream renderer**

Run:

~~~bash
python3 templates/sola-covers/render.py templates/sola-covers/examples/contents.json --out /private/tmp/sola-cover-smoke
~~~

Expected: 4 PNG/SVG pairs in /private/tmp/sola-cover-smoke and four 1080 × 1080 PNGs.

- [ ] **Step 6: Commit the renderer baseline**

~~~bash
git add USAGE.md templates/sola-covers
git commit -m "chore: vendor official Sola cover renderer"
~~~

---

### Task 2: Build and Test the HerStory Image-Window Compositor

**Files:**
- Create: poster/assets/source/herstory/herstory-gradient-mark.jpg
- Create: poster/assets/source/herstory/herstory-white-lockup.jpg
- Create: poster/assets/source/herstory/herstory-black-lockup.jpg
- Create: poster/scripts/compose_image_windows.py
- Create: poster/tests/test_composition.py
- Generate: poster/assets/composed/circuit-signal.png
- Generate: poster/assets/composed/quiet-editorial.png

**Interfaces:**
- Consumes: three renamed HerStory JPEGs, intelligence.png, and ChakraPetch-Bold.ttf
- Produces: white_unmatte(Image) -> Image, white_ink_from_black(Image) -> Image, dark_ink_from_white(Image) -> Image, build_circuit_signal(...) -> Image, build_quiet_editorial(...) -> Image, and two RGB PNGs exactly 1080 × 478

- [ ] **Step 1: Copy only the three usable HerStory assets**

Run:

~~~bash
mkdir -p poster/assets/source/herstory poster/assets/composed poster/scripts poster/tests
cp '/Users/wendy/Library/Containers/com.tencent.xinWeChat/Data/Documents/xwechat_files/wxid_z1uz9svytgja22_3555/temp/RWTemp/2026-12/5b6a2929a03bab2d1f5c5f68da51dbcb.jpg' poster/assets/source/herstory/herstory-gradient-mark.jpg
cp '/Users/wendy/Library/Containers/com.tencent.xinWeChat/Data/Documents/xwechat_files/wxid_z1uz9svytgja22_3555/temp/RWTemp/2026-12/f09090bdc76dfd69c1f018a8b928cc7d.jpg' poster/assets/source/herstory/herstory-white-lockup.jpg
cp '/Users/wendy/Library/Containers/com.tencent.xinWeChat/Data/Documents/xwechat_files/wxid_z1uz9svytgja22_3555/temp/RWTemp/2026-12/2366496ba70aa0b5c50dd8fb9e23f291.jpg' poster/assets/source/herstory/herstory-black-lockup.jpg
~~~

Expected dimensions: 3874×1280, 3500×1157, and 3874×1280. Do not copy the verified blank fourth JPEG.

- [ ] **Step 2: Write the failing composition tests**

Create poster/tests/test_composition.py with these tests:

~~~python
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
~~~

- [ ] **Step 3: Run the tests and verify the module is missing**

Run:

~~~bash
python3 -m unittest poster.tests.test_composition -v
~~~

Expected: FAIL with ModuleNotFoundError for poster.scripts.compose_image_windows.

- [ ] **Step 4: Implement extraction and composition**

Create poster/scripts/compose_image_windows.py with these constants:

~~~python
CANVAS = (1080, 478)
OFFWHITE = (250, 250, 237)
DARK = (33, 33, 33)
CREDIT = "Visual assets by mushenzhen"
MARK_ROI = (192, 198, 974, 1103)
WHITE_LOCKUP_ROI = (1050, 250, 3300, 950)
BLACK_LOCKUP_ROI = (1175, 320, 3664, 1000)
~~~

Implement exact behavior:

- white_unmatte converts RGB to float NumPy values in [0,1], estimates alpha as clip((1 - minimum RGB channel) × 1.05, 0, 1), reconstructs foreground as (rgb - (1 - alpha)) / max(alpha, 1e-6), and returns straight-alpha RGBA. This prevents white JPEG halos.
- white_ink_from_black uses grayscale luminance as alpha with fixed white RGB.
- dark_ink_from_white uses inverse grayscale luminance as alpha with fixed (33,33,33) RGB.
- Crop extracted RGBA images to getbbox and resize proportionally with Image.Resampling.LANCZOS.
- A: fit intelligence.png to 1080 × 478; apply a (33,33,33,132) scrim; fit the mark in (55,70)–(360,405); fit the white lockup in (400,118)–(1010,348); render the credit at (1040,455), right-baseline anchored, in bundled Chakra Petch at 18 px.
- C: fill #FAFAED; fit the mark in (70,75)–(370,410); fit the black lockup in (410,116)–(1010,352); render the credit at (1040,455) in #212121 with the same font and size.
- Flatten to RGB and save lossless PNG.
- CLI arguments are --herstory-source, --ai-art, --fonts, and --out.

- [ ] **Step 5: Make the tests pass and generate both windows**

Run:

~~~bash
python3 -m unittest poster.tests.test_composition -v
python3 poster/scripts/compose_image_windows.py --herstory-source poster/assets/source/herstory --ai-art templates/sola-covers/assets/art/intelligence.png --fonts templates/sola-covers/assets/fonts --out poster/assets/composed
~~~

Expected: all tests PASS and both output files are RGB 1080 × 478 PNGs.

- [ ] **Step 6: Commit the compositor and source assets**

~~~bash
git add poster/assets/source/herstory poster/assets/composed poster/scripts/compose_image_windows.py poster/tests/test_composition.py
git commit -m "feat: compose HerStory poster image windows"
~~~

---

### Task 3: Add and Validate the Two Event Configurations

**Files:**
- Create: poster/events/herstory-ai-hardware-circuit-signal.json
- Create: poster/events/herstory-ai-hardware-quiet-editorial.json
- Create: poster/events/events.json
- Create: poster/tests/test_event_configs.py

**Interfaces:**
- Consumes: the two composed image-window PNGs
- Produces: two individual renderer records and one batch array containing those records unchanged

- [ ] **Step 1: Write failing canonical-data tests**

Create poster/tests/test_event_configs.py with:

~~~python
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
            self.assertEqual(Image.open(image).size, (1080, 478))

    def test_batch_matches_individual_records(self):
        expected = [
            self.load("herstory-ai-hardware-circuit-signal.json"),
            self.load("herstory-ai-hardware-quiet-editorial.json"),
        ]
        self.assertEqual(self.load("events.json"), expected)

if __name__ == "__main__":
    unittest.main()
~~~

- [ ] **Step 2: Run tests and confirm files are absent**

Run:

~~~bash
python3 -m unittest poster.tests.test_event_configs -v
~~~

Expected: FAIL with FileNotFoundError for the first event JSON.

- [ ] **Step 3: Create the exact records**

Each object contains every EXPECTED_COMMON field. A adds:

~~~json
{
  "key": "herstory-ai-hardware-circuit-signal",
  "image": "../assets/composed/circuit-signal.png",
  "image_background": "#212121"
}
~~~

C adds:

~~~json
{
  "key": "herstory-ai-hardware-quiet-editorial",
  "image": "../assets/composed/quiet-editorial.png",
  "image_background": "#FAFAED"
}
~~~

Create events.json as a two-element array containing the complete A record followed by the complete C record.

- [ ] **Step 4: Validate syntax and make tests pass**

Run:

~~~bash
python3 -m json.tool poster/events/herstory-ai-hardware-circuit-signal.json
python3 -m json.tool poster/events/herstory-ai-hardware-quiet-editorial.json
python3 -m json.tool poster/events/events.json
python3 -m unittest poster.tests.test_event_configs -v
~~~

Expected: all JSON parses and all tests PASS.

- [ ] **Step 5: Commit the event records**

~~~bash
git add poster/events poster/tests/test_event_configs.py
git commit -m "feat: add AI workshop cover configurations"
~~~

---

### Task 4: Render and Automatically Verify Both PNG/SVG Pairs

**Files:**
- Create: poster/scripts/verify_outputs.py
- Create: poster/tests/test_verify_outputs.py
- Create: poster/README.md
- Create: poster/credits.txt
- Generate: poster/output/PNG/*.png
- Generate: poster/output/SVG/*.svg

**Interfaces:**
- Consumes: poster/events/events.json and the official renderer
- Produces: validate_png(path) -> list[str], validate_svg(path) -> list[str], verify_output(output_root, keys) -> None, and two verified PNG/SVG pairs

- [ ] **Step 1: Write failing verifier tests**

Create temporary fixtures in poster/tests/test_verify_outputs.py. The valid SVG fixture contains the exact title and every text ID below; the invalid PNG is 100 × 100. Assert:

~~~python
self.assertIn("expected 1080x1080", validate_png(small_png)[0])
self.assertEqual(validate_png(valid_png), [])
self.assertEqual(validate_svg(valid_svg), [])
self.assertIn("title-en-2", " ".join(validate_svg(svg_missing_second_title)))
~~~

- [ ] **Step 2: Run tests and confirm the verifier is missing**

Run:

~~~bash
python3 -m unittest poster.tests.test_verify_outputs -v
~~~

Expected: FAIL with ModuleNotFoundError for poster.scripts.verify_outputs.

- [ ] **Step 3: Implement strict output verification**

Create poster/scripts/verify_outputs.py with:

~~~python
EXPECTED_TITLE = "AI 硬件手作课：亲手做一个「门外安全哨兵」 / AI Hardware Craft for Total Beginners"
EXPECTED_TEXT = {
    "program": "W03 / AI",
    "program-zh": "AI 周",
    "session": "HERSTORY · TAKE-HOME KIT INCLUDED",
    "title-en-1": "AI HARDWARE CRAFT",
    "title-en-2": "FOR TOTAL BEGINNERS",
    "title-zh": "AI 硬件手作课：门外安全哨兵",
    "date": "12.16",
    "weekday": "WED",
    "time": "16:00–18:00",
}
EXPECTED_KEYS = (
    "herstory-ai-hardware-circuit-signal",
    "herstory-ai-hardware-quiet-editorial",
)
~~~

validate_png checks existence, PNG format, and exact 1080 × 1080 size. validate_svg parses XML, verifies 1080 width/height/viewBox, exact title metadata, all IDs and values above, and an embedded data:image/png;base64 image. verify_output aggregates errors for both keys and exits nonzero with one error per line; success prints PASS: 2 verified PNG/SVG pairs.

- [ ] **Step 4: Make verifier tests pass**

Run:

~~~bash
python3 -m unittest poster.tests.test_verify_outputs -v
~~~

Expected: all verifier tests PASS.

- [ ] **Step 5: Render both covers in one invocation**

Run:

~~~bash
python3 templates/sola-covers/render.py poster/events/events.json --out poster/output
~~~

Expected: 2 PNG/SVG pairs in poster/output

- [ ] **Step 6: Run semantic, dimensional, and XML verification**

Run:

~~~bash
python3 poster/scripts/verify_outputs.py --output poster/output
xmllint --noout poster/output/SVG/herstory-ai-hardware-circuit-signal.svg poster/output/SVG/herstory-ai-hardware-quiet-editorial.svg
sips -g pixelWidth -g pixelHeight -g format poster/output/PNG/herstory-ai-hardware-circuit-signal.png poster/output/PNG/herstory-ai-hardware-quiet-editorial.png
file poster/output/PNG/*.png poster/output/SVG/*.svg
~~~

Expected: verifier PASS; both PNGs are 1080 × 1080; both SVGs parse.

- [ ] **Step 7: Document reproduction and attribution**

poster/README.md contains the exact composition, render, test, and verification commands from Tasks 2–4. poster/credits.txt contains:

~~~text
Organizer artwork: HerStory (user-provided source files)
Cover template and Week 3 · AI visual assets: mushenzhen
Required attribution retained in both covers: Visual assets by mushenzhen
~~~

- [ ] **Step 8: Commit the verified production package**

~~~bash
git add poster/scripts/verify_outputs.py poster/tests/test_verify_outputs.py poster/README.md poster/credits.txt poster/output/PNG poster/output/SVG
git commit -m "feat: render and verify HerStory workshop covers"
~~~

---

### Task 5: Create the Side-by-Side Review Sheet and Complete Visual QA

**Files:**
- Create: poster/scripts/make_comparison.py
- Generate: poster/output/comparison.png
- Modify only if visual inspection finds a defect: poster/scripts/compose_image_windows.py

**Interfaces:**
- Consumes: two verified 1080 × 1080 cover PNGs and bundled Chakra Petch Bold
- Produces: a 2220 × 1160 RGB comparison sheet and final visually inspected deliverables

- [ ] **Step 1: Implement the comparison sheet**

Create poster/scripts/make_comparison.py to build an RGB #FAFAED canvas of 2220 × 1160, place A at (20,60), C at (1120,60), and draw A · CIRCUIT SIGNAL and C · QUIET EDITORIAL above them using bundled Chakra Petch Bold at 30 px in #212121. Accept --output-root and write comparison.png there.

- [ ] **Step 2: Generate and validate it**

Run:

~~~bash
python3 poster/scripts/make_comparison.py --output-root poster/output
python3 -c 'from PIL import Image; im=Image.open("poster/output/comparison.png"); assert im.size==(2220,1160) and im.mode=="RGB"; print("PASS: comparison sheet")'
~~~

Expected: PASS: comparison sheet

- [ ] **Step 3: Inspect all final artwork at full size**

Open:

~~~text
poster/output/PNG/herstory-ai-hardware-circuit-signal.png
poster/output/PNG/herstory-ai-hardware-quiet-editorial.png
poster/output/comparison.png
~~~

Check at 100%: no pale JPEG halo, no unintended white corners, preserved logo geometry, legible tagline, clean credit, correct circuit visibility, no collisions, and equivalent visual weight.

- [ ] **Step 4: Inspect thumbnail behavior**

Create temporary 270 × 270 previews with Pillow and inspect them. Confirm the title, date, time, HerStory monogram, and A/C distinction remain recognizable. If a defect is found, change only one composition variable per iteration—scrim opacity, one bounding box, or credit color—then rerun composition, render, and verification.

- [ ] **Step 5: Run the complete final verification suite**

Run:

~~~bash
python3 -m unittest discover -s poster/tests -v
python3 poster/scripts/verify_outputs.py --output poster/output
xmllint --noout poster/output/SVG/*.svg
shasum -a 256 poster/output/PNG/*.png poster/output/SVG/*.svg poster/output/comparison.png
git diff --check
git status --short
~~~

Expected: all tests PASS, verifier PASS, XML valid, hashes printed, no whitespace errors, and only intentional files changed.

- [ ] **Step 6: Commit comparison and targeted visual corrections**

~~~bash
git add poster/scripts/make_comparison.py poster/output/comparison.png poster/scripts/compose_image_windows.py poster/assets/composed poster/output/PNG poster/output/SVG
git commit -m "feat: add A-C poster comparison"
~~~

- [ ] **Step 7: Present the choice**

Show both individual PNGs and comparison.png inline. Link PNG, SVG, JSON, composed image-window, spec, and plan files by absolute path. State verified dimensions and ask the user to choose A or C. Do not publish or alter the live Sola event without a separate explicit request.
