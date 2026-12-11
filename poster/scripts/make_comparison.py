"""Build a full-resolution side-by-side review sheet for the two covers."""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def make_comparison(output_root):
    output_root = Path(output_root)
    font_path = (Path(__file__).resolve().parents[2] / "templates" /
                 "sola-covers" / "assets" / "fonts" / "ChakraPetch-Bold.ttf")
    canvas = Image.new("RGB", (2220, 1160), "#FAFAED")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(font_path), 30)
    variants = (
        ("circuit-signal", "A · CIRCUIT SIGNAL", 20),
        ("quiet-editorial", "C · QUIET EDITORIAL", 1120),
    )
    for slug, label, left in variants:
        source = output_root / "PNG" / f"herstory-ai-hardware-{slug}.png"
        with Image.open(source) as cover:
            if cover.size != (1080, 1080):
                raise ValueError(f"Expected a 1080 × 1080 cover: {source}")
            canvas.paste(cover.convert("RGB"), (left, 60))
        draw.text((left, 14), label, font=font, fill="#212121", anchor="lt")
    destination = output_root / "comparison.png"
    canvas.save(destination, format="PNG")
    return destination


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-root", type=Path, required=True)
    args = parser.parse_args()
    print(make_comparison(args.output_root))


if __name__ == "__main__":
    main()
