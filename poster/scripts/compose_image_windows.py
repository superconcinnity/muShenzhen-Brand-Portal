"""Extract supplied HerStory pixels and compose the two poster image windows."""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps


CANVAS = (1080, 478)
OFFWHITE = (250, 250, 237)
DARK = (33, 33, 33)
CREDIT = "Visual assets by mushenzhen"
MARK_ROI = (192, 198, 974, 1103)
WHITE_LOCKUP_ROI = (1050, 250, 3300, 950)
BLACK_LOCKUP_ROI = (1175, 320, 3664, 1000)


def white_unmatte(image):
    """Remove the white JPEG matte, preserving opaque gradient interiors."""
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32)
    difference = 255.0 - rgb
    # Ignore near-white JPEG noise. Only strong color can seed an opaque core;
    # pale ringing around the JPEG boundary is part of the edge, not solid ink.
    contrast = difference.max(axis=2)
    colored = contrast > 10
    core = np.asarray(Image.fromarray((contrast > 64).astype(np.uint8) * 255).filter(
        ImageFilter.MinFilter(5)
    )) > 0
    if not core.any():  # Tiny swatches can have no two-pixel interior.
        core = colored

    # Estimate neighboring ink only in the narrow edge band. The local gradient
    # changes slowly over this 9px neighborhood, unlike the white matte.
    reference = np.stack([
        np.asarray(Image.fromarray(np.where(core, difference[..., channel], 0)
                                   .astype(np.uint8)).filter(ImageFilter.MaxFilter(9)))
        for channel in range(3)
    ], axis=2).astype(np.float32)
    alpha = np.clip(
        (difference * reference).sum(axis=2)
        / np.maximum((reference * reference).sum(axis=2), 1), 0, 1
    )
    alpha[core | (alpha >= 0.98)] = 1
    alpha[~colored] = 0
    foreground = 255.0 - difference / np.maximum(
        alpha[..., None], 1e-6
    )
    rgba = np.dstack((np.clip(foreground, 0, 255), alpha * 255))
    return Image.fromarray(np.rint(rgba).astype(np.uint8))


def white_ink_from_black(image):
    """Use the supplied white lockup's luminance as its opacity."""
    result = Image.new("RGBA", image.size, (255, 255, 255, 0))
    result.putalpha(image.convert("L"))
    return result


def dark_ink_from_white(image):
    """Use the supplied dark lockup's inverse luminance as its opacity."""
    result = Image.new("RGBA", image.size, (*DARK, 0))
    result.putalpha(ImageOps.invert(image.convert("L")))
    return result


def _place(canvas, extracted, bounds):
    """Crop transparent margins, then center a proportional fit in bounds."""
    extracted = extracted.crop(extracted.getbbox())
    left, top, right, bottom = bounds
    fitted = ImageOps.contain(
        extracted, (right - left, bottom - top), Image.Resampling.LANCZOS
    )
    canvas.alpha_composite(
        fitted,
        (left + (right - left - fitted.width) // 2,
         top + (bottom - top - fitted.height) // 2),
    )


def _finish(canvas, font_path, color, output_path):
    font = ImageFont.truetype(str(font_path), 18)
    ImageDraw.Draw(canvas).text(
        (1040, 455), CREDIT, font=font, fill=color, anchor="rs"
    )
    result = canvas.convert("RGB")
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    result.save(output_path, format="PNG")
    return result


def build_circuit_signal(mark_path, lockup_path, ai_art_path, font_path, output_path):
    """Compose the dark circuit-signal window from the original assets."""
    with Image.open(ai_art_path) as art:
        canvas = ImageOps.fit(art.convert("RGB"), CANVAS,
                              Image.Resampling.LANCZOS).convert("RGBA")
    canvas = Image.alpha_composite(canvas, Image.new("RGBA", CANVAS, (*DARK, 157)))
    with Image.open(mark_path) as mark:
        _place(canvas, white_unmatte(mark.crop(MARK_ROI)), (55, 70, 360, 405))
    with Image.open(lockup_path) as lockup:
        _place(canvas, white_ink_from_black(lockup.crop(WHITE_LOCKUP_ROI)),
               (400, 118, 1010, 348))
    return _finish(canvas, font_path, (255, 255, 255), output_path)


def build_quiet_editorial(mark_path, lockup_path, font_path, output_path):
    """Compose the off-white editorial window from the original assets."""
    canvas = Image.new("RGBA", CANVAS, (*OFFWHITE, 255))
    with Image.open(mark_path) as mark:
        _place(canvas, white_unmatte(mark.crop(MARK_ROI)), (70, 75, 370, 410))
    with Image.open(lockup_path) as lockup:
        _place(canvas, dark_ink_from_white(lockup.crop(BLACK_LOCKUP_ROI)),
               (410, 116, 1010, 352))
    return _finish(canvas, font_path, DARK, output_path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--herstory-source", type=Path, required=True)
    parser.add_argument("--ai-art", type=Path, required=True)
    parser.add_argument("--fonts", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    mark = args.herstory_source / "herstory-gradient-mark.jpg"
    font = args.fonts / "ChakraPetch-Bold.ttf"
    build_circuit_signal(
        mark, args.herstory_source / "herstory-white-lockup.jpg", args.ai_art,
        font, args.out / "circuit-signal.png",
    )
    build_quiet_editorial(
        mark, args.herstory_source / "herstory-black-lockup.jpg", font,
        args.out / "quiet-editorial.png",
    )


if __name__ == "__main__":
    main()
