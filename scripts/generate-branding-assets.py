"""Generate DailyWin branding assets for Expo."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BG = "#F4F6FA"
PRIMARY = "#2563EB"
DARK = "#111827"
GRAY = "#6B7280"
WHITE = "#FFFFFF"
LINE = "#CBD5E1"
RING = "#D1D5DB"

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def rgb(hex_color: str) -> tuple[int, int, int]:
    hex_color = hex_color.lstrip("#")
    return tuple(int(hex_color[i : i + 2], 16) for i in (0, 2, 4))


def load_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def draw_checkmark(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    scale: float,
    color: tuple[int, int, int],
) -> None:
    arm = max(2, int(7 * scale))
    stroke = max(2, int(3 * scale))
    draw.line(
        [
            (cx - arm, cy),
            (cx - arm // 3, cy + arm),
            (cx + arm + 1, cy - arm // 2),
        ],
        fill=color,
        width=stroke,
        joint="curve",
    )


def draw_checklist_logo(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    scale: float = 1.0,
) -> None:
    row_gap = int(34 * scale)
    circle_r = max(3, int(11 * scale))
    line_h = max(3, int(8 * scale))
    line_lengths = [int(92 * scale), int(78 * scale), int(86 * scale)]
    line_radius = max(2, int(4 * scale))
    circle_x = cx - int(58 * scale)
    line_x = cx - int(34 * scale)

    rows = 3
    total_height = (rows - 1) * row_gap
    start_y = cy - total_height // 2

    for index in range(rows):
        row_y = start_y + index * row_gap
        circle_cy = row_y

        if index == 0:
            draw.ellipse(
                [
                    circle_x - circle_r,
                    circle_cy - circle_r,
                    circle_x + circle_r,
                    circle_cy + circle_r,
                ],
                fill=rgb(PRIMARY),
            )
            draw_checkmark(draw, circle_x, circle_cy, scale, rgb(WHITE))
        else:
            draw.ellipse(
                [
                    circle_x - circle_r,
                    circle_cy - circle_r,
                    circle_x + circle_r,
                    circle_cy + circle_r,
                ],
                outline=rgb(RING),
                width=max(2, int(2.5 * scale)),
            )

        line_len = line_lengths[index]
        draw.rounded_rectangle(
            [
                line_x,
                circle_cy - line_h // 2,
                line_x + line_len,
                circle_cy + line_h // 2,
            ],
            radius=line_radius,
            fill=rgb(LINE if index > 0 else PRIMARY),
        )


def create_icon(size: int, *, padding_ratio: float = 0.2) -> Image.Image:
    image = Image.new("RGB", (size, size), rgb(BG))
    draw = ImageDraw.Draw(image)
    usable = size * (1 - padding_ratio * 2)
    scale = usable / 180
    draw_checklist_logo(draw, size // 2, size // 2, scale)
    return image


def create_splash_screen() -> Image.Image:
    width, height = 1284, 2778
    image = Image.new("RGB", (width, height), rgb(BG))
    draw = ImageDraw.Draw(image)

    logo_scale = 2.2
    logo_cy = int(height * 0.34)
    draw_checklist_logo(draw, width // 2, logo_cy, logo_scale)

    title_font = load_font(92, bold=True)
    tagline_font = load_font(42, bold=False)

    title = "DailyWin"
    tagline = "Stack small wins every day."

    title_y = logo_cy + int(150 * logo_scale)
    title_bbox = draw.textbbox((0, 0), title, font=title_font)
    title_w = title_bbox[2] - title_bbox[0]
    draw.text(
        ((width - title_w) // 2, title_y),
        title,
        fill=rgb(DARK),
        font=title_font,
    )

    tagline_bbox = draw.textbbox((0, 0), tagline, font=tagline_font)
    tagline_w = tagline_bbox[2] - tagline_bbox[0]
    draw.text(
        ((width - tagline_w) // 2, title_y + 96),
        tagline,
        fill=rgb(GRAY),
        font=tagline_font,
    )

    return image


def create_favicon() -> Image.Image:
    image = Image.new("RGB", (48, 48), rgb(BG))
    draw = ImageDraw.Draw(image)
    draw_checklist_logo(draw, 24, 24, 0.19)
    return image


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)

    outputs = {
        "icon.png": create_icon(1024, padding_ratio=0.2),
        "adaptive-icon.png": create_icon(1024, padding_ratio=0.28),
        "splash-icon.png": create_splash_screen(),
        "favicon.png": create_favicon(),
    }

    for name, image in outputs.items():
        path = ASSETS / name
        image.save(path, format="PNG", optimize=True)
        print(f"Wrote {path.name}: {image.size[0]}x{image.size[1]}, {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
