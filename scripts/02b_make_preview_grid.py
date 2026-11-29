import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parent.parent
WORK_DIR = REPO_ROOT / "work"


def load_font(size: int):
    candidates = [
        "C:/Windows/Fonts/msyh.ttc",
        "C:/Windows/Fonts/msyhbd.ttc",
        "/System/Library/Fonts/PingFang.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
    ]
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def fmt_time(sec: float) -> str:
    m = int(sec // 60)
    s = sec % 60
    return f"{m:02d}:{s:04.1f}"


def fit_text(text: str, font, max_px: int) -> str:
    """按像素宽度裁字，超宽就用 … 收尾（格子只有 500px，长 id 会被切掉）。"""
    try:
        if font.getlength(text) <= max_px:
            return text
        while text and font.getlength(text + "…") > max_px:
            text = text[:-1]
        return text + "…"
    except AttributeError:  # 极老版本的 PIL 没有 getlength
        per_char = max(1, max_px // max(1, len(text)))
        return text[: per_char * 2]


def main():
    board = json.loads((WORK_DIR / "storyboard.resolved.json").read_text(encoding="utf-8-sig"))
    items = board.get("items", [])
    if not items:
        return

    cols = 3
    rows = math.ceil(len(items) / cols)
    cell_w = 500
    header_h = 74
    img_max_h = 520
    cell_h = header_h + img_max_h
    pad = 24

    canvas_w = cols * cell_w + (cols + 1) * pad
    canvas_h = rows * cell_h + (rows + 1) * pad
    canvas = Image.new("RGB", (canvas_w, canvas_h), (8, 13, 25))
    draw = ImageDraw.Draw(canvas)

    font_title = load_font(20)
    font_sub = load_font(17)

    for idx, it in enumerate(items):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (cell_w + pad)
        y0 = pad + r * (cell_h + pad)

        draw.rounded_rectangle(
            (x0, y0, x0 + cell_w, y0 + cell_h),
            radius=14,
            fill=(15, 23, 42),
            outline=(56, 189, 248) if it.get("mode") == "arch_pip" else (51, 65, 85),
            width=2,
        )

        # 元信息按像素宽度截断：500px 的格子放不下长 id + 模板名，之前会被右边缘切掉
        meta = fit_text(f"[{it['id']}] {fmt_time(it['start_sec'])}-{fmt_time(it['end_sec'])} | {it['mode']}",
                        font_title, cell_w - 28)
        tag = fit_text(f"{it['composition']} · 触发句: {it.get('trigger_text', '')[:20]}",
                       font_sub, cell_w - 28)
        draw.text((x0 + 14, y0 + 10), meta, fill=(56, 189, 248), font=font_title)
        draw.text((x0 + 14, y0 + 42), tag, fill=(203, 213, 225), font=font_sub)

        still_path = Path(it["still_path"])
        if not still_path.is_absolute():
            still_path = REPO_ROOT / still_path
        if still_path.exists():
            im = Image.open(still_path).convert("RGBA")
            scale = min((cell_w - 20) / im.width, (img_max_h - 16) / im.height)
            nw, nh = int(im.width * scale), int(im.height * scale)
            im = im.resize((nw, nh), Image.Resampling.LANCZOS)
            px = x0 + (cell_w - nw) // 2
            py = y0 + header_h + (img_max_h - nh) // 2
            canvas.paste(im, (px, py), im)

    out_path = WORK_DIR / "preview_grid.png"
    canvas.save(out_path)
    print(f"审片拼图已生成 -> {out_path} ({len(items)} 个镜头)")


if __name__ == "__main__":
    main()
