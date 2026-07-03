"""Generate placeholder DailyWin branding assets for Expo."""

from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BG = "#F4F6FA"
PRIMARY = "#2563EB"
DARK = "#111827"
WHITE = "#FFFFFF"

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def rgb(hex_color: str) -> tuple[int, int, int]:
    hex_color = hex_color.lstrip("#")
    return tuple(int(hex_color[i : i + 2], 16) for i in (0, 2, 4))


def draw_stacked_bars(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    scale: float = 1.0,
    *,
    show_checkmark: bool = True,
) -> None:
    bar_heights = [int(28 * scale), int(24 * scale), int(20 * scale)]
    bar_widths = [int(120 * scale), int(96 * scale), int(72 * scale)]
    gap = max(2, int(8 * scale))
    radius = max(2, int(10 * scale))

    total_height = sum(bar_heights) + gap * 2
    y = cy - total_height // 2

    for height, width in zip(bar_heights, bar_widths):
        x0 = cx - width // 2
        x1 = cx + width // 2
        y1 = y + height
        draw.rounded_rectangle([x0, y, x1, y1], radius=radius, fill=rgb(PRIMARY))
        y = y1 + gap

    if show_checkmark:
        top_height = bar_heights[-1]
        top_width = bar_widths[-1]
        top_y = cy - total_height // 2 + bar_heights[0] + gap + bar_heights[1] + gap
        check_cx = cx
        check_cy = top_y + top_height // 2
        arm = max(2, int(7 * scale))
        stroke = max(2, int(3 * scale))
        draw.line(
            [
                (check_cx - arm, check_cy),
                (check_cx - arm // 3, check_cy + arm),
                (check_cx + arm + 1, check_cy - arm // 2),
            ],
            fill=rgb(WHITE),
            width=stroke,
            joint="curve",
        )


def create_icon(size: int, *, logo_scale: float, padding_ratio: float = 0.22) -> Image.Image:
    image = Image.new("RGBA", (size, size), rgb(BG) + (255,))
    draw = ImageDraw.Draw(image)
    usable = size * (1 - padding_ratio * 2)
    scale = usable / 180
    draw_stacked_bars(draw, size // 2, size // 2, scale)
    return image.convert("RGB")


def load_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def create_splash_icon() -> Image.Image:
    width, height = 640, 420
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    logo_cy = 130
    draw_stacked_bars(draw, width // 2, logo_cy, scale=1.35)

    title_font = load_font(54, bold=True)
    title = "DailyWin"
    bbox = draw.textbbox((0, 0), title, font=title_font)
    text_w = bbox[2] - bbox[0]
    draw.text(
        ((width - text_w) // 2, 220),
        title,
        fill=rgb(DARK),
        font=title_font,
    )

    return image


def create_favicon() -> Image.Image:
    image = Image.new("RGBA", (48, 48), rgb(BG) + (255,))
    draw = ImageDraw.Draw(image)
    draw_stacked_bars(draw, 24, 24, scale=0.22, show_checkmark=False)
    return image.convert("RGB")


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)

    create_icon(1024, logo_scale=1.0, padding_ratio=0.22).save(
        ASSETS / "icon.png", format="PNG", optimize=True
    )
    create_icon(1024, logo_scale=0.72, padding_ratio=0.17).save(
        ASSETS / "adaptive-icon.png", format="PNG", optimize=True
    )
    create_splash_icon().save(ASSETS / "splash-icon.png", format="PNG", optimize=True)
    create_favicon().save(ASSETS / "favicon.png", format="PNG", optimize=True)

    print("Generated DailyWin branding assets in:", ASSETS)


if __name__ == "__main__":
    main()
