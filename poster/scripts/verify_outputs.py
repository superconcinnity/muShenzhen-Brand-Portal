"""Validate the dimensions and event semantics of the two production covers."""

import argparse
import base64
import binascii
import io
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image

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
SVG = "{http://www.w3.org/2000/svg}"
XLINK_HREF = "{http://www.w3.org/1999/xlink}href"


def validate_png(path) -> list[str]:
    """Return all format/dimension errors for one PNG, including unreadable files."""
    path = Path(path)
    if not path.is_file():
        return [f"{path}: missing PNG file"]
    errors = []
    try:
        with Image.open(path) as image:
            if image.format != "PNG":
                errors.append(f"{path}: expected PNG format, got {image.format}")
            if image.size != (1080, 1080):
                errors.append(f"{path}: expected 1080x1080, got {image.width}x{image.height}")
            image.verify()
    except (OSError, SyntaxError, ValueError) as exc:
        errors.append(f"{path}: cannot read PNG: {exc}")
    return errors


def validate_svg(path) -> list[str]:
    """Return geometry, metadata, text, and embedded-image errors for one SVG."""
    path = Path(path)
    if not path.is_file():
        return [f"{path}: missing SVG file"]
    try:
        root = ET.parse(path).getroot()
    except (OSError, ET.ParseError) as exc:
        return [f"{path}: cannot parse SVG: {exc}"]
    errors = []
    if root.tag != f"{SVG}svg":
        errors.append(f"{path}: expected SVG root element")
    for attribute, expected in (("width", "1080"), ("height", "1080"),
                                ("viewBox", "0 0 1080 1080")):
        if root.get(attribute) != expected:
            errors.append(f"{path}: expected {attribute}={expected!r}, got {root.get(attribute)!r}")
    titles = root.findall(f"{SVG}title")
    if len(titles) != 1 or "".join(titles[0].itertext()) != EXPECTED_TITLE:
        errors.append(f"{path}: expected exactly one title with value {EXPECTED_TITLE!r}")
    for identifier, expected in EXPECTED_TEXT.items():
        elements = [element for element in root.iter() if element.get("id") == identifier]
        if (len(elements) != 1 or elements[0].tag != f"{SVG}text"
                or "".join(elements[0].itertext()) != expected):
            errors.append(f"{path}: expected one text id={identifier!r} with value {expected!r}")
    prefix = "data:image/png;base64,"
    embedded = [
        value[len(prefix):]
        for element in root.iter(f"{SVG}image")
        for value in (element.get("href", ""), element.get(XLINK_HREF, ""))
        if value.startswith(prefix)
    ]
    if not embedded:
        errors.append(f"{path}: missing embedded data:image/png;base64 image")
    for payload in embedded:
        try:
            decoded = base64.b64decode(payload, validate=True)
        except (binascii.Error, ValueError) as exc:
            errors.append(f"{path}: invalid embedded PNG Base64: {exc}")
            continue
        try:
            with Image.open(io.BytesIO(decoded)) as image:
                if image.format != "PNG":
                    errors.append(f"{path}: embedded image expected PNG, got {image.format}")
                if image.size != (1080, 478):
                    errors.append(f"{path}: embedded PNG expected 1080x478, "
                                  f"got {image.width}x{image.height}")
                image.verify()
        except (OSError, SyntaxError, ValueError) as exc:
            errors.append(f"{path}: cannot read embedded PNG: {exc}")
    return errors


def verify_output(output_root, keys) -> None:
    """Verify every pair, reporting all errors before exiting unsuccessfully."""
    output_root = Path(output_root)
    keys = tuple(keys)
    errors = []
    for key in keys:
        errors.extend(validate_png(output_root / "PNG" / f"{key}.png"))
        errors.extend(validate_svg(output_root / "SVG" / f"{key}.svg"))
    if errors:
        print("\n".join(errors), file=sys.stderr)
        raise SystemExit(1)
    print(f"PASS: {len(keys)} verified PNG/SVG pairs")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("poster/output"))
    args = parser.parse_args()
    verify_output(args.output, EXPECTED_KEYS)


if __name__ == "__main__":
    main()
