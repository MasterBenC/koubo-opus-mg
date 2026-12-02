import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

REPO_ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = REPO_ROOT / "config.json"
WORK_DIR = REPO_ROOT / "work"
CACHE_DIR = WORK_DIR / "cache"
MEDIA_DIR = WORK_DIR / "media"

# 与 src/tokens.ts 的 TOKENS.stage 保持一致（1080×1920 基准下的渲染尺寸，单位 px）
STAGE_DIMS = {"top_card": (892, 640), "arch_pip": (892, 920), "full": (1080, 1920)}
STAGE_HEIGHTS = {key: size[1] for key, size in STAGE_DIMS.items()}
VALID_BROLL_FITS = {"crop", "fit"}


def read_json(path: Path):
    # utf-8-sig: 兼容 PowerShell / 记事本等工具写出带 BOM 的 json
    return json.loads(path.read_text(encoding="utf-8-sig"))


def probe_video(video_path: Path):
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,r_frame_rate",
        "-of", "json", str(video_path),
    ]
    info = json.loads(subprocess.check_output(cmd, text=True))["streams"][0]
    return int(info["width"]), int(info["height"]), info["r_frame_rate"]


def has_audio_stream(video_path: Path) -> bool:
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "a",
        "-show_entries", "stream=index", "-of", "csv=p=0", str(video_path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return bool(out)


def input_index(inputs) -> int:
    """返回下一个将要加入的输入在 ffmpeg 中的序号。

    注意：不能再用 len(inputs)//2 —— -loop / -framerate 这类选项不是输入，
    会把索引算飞（arch_pip 分支历史上就因此必然渲染失败）。
    """
    return sum(1 for arg in inputs if arg == "-i")


PIP_PAD = 26


def even(value: int) -> int:
    return max(2, value - value % 2)


def resolve_broll_path(raw: str) -> Path:
    path = Path(raw).expanduser()
    if not path.is_absolute():
        path = REPO_ROOT / path
    path = path.resolve()
    try:
        path.relative_to(MEDIA_DIR.resolve())
    except ValueError as exc:
        raise ValueError(f"broll_video 必须位于 work/media/ 下：{raw}") from exc
    if not path.is_file():
        raise ValueError(f"broll_video 不存在：{path}")
    return path


def ensure_broll_mask(width: int, height: int, radius: int) -> Path:
    """B-roll 圆角遮罩；与 HUD 的圆角外框对齐，避免矩形素材露出边角。"""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    mask_path = CACHE_DIR / f"broll_mask_{width}x{height}_r{radius}.png"
    if not mask_path.exists():
        mask = Image.new("L", (width, height), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            (0, 0, width - 1, height - 1), radius=radius, fill=255
        )
        mask.save(mask_path)
    return mask_path


def collect_broll_items(items):
    """校验并预解析 broll 参数，避免合成到一半才发现素材缺失。"""
    collected = []
    for item in items:
        raw = item.get("broll_video")
        if not raw:
            continue
        mode = item.get("mode", "top_card")
        if mode == "full":
            raise ValueError(f"broll_video 只支持 top_card / arch_pip，item={item.get('id')} 是 full")
        fit = str(item.get("broll_fit", "crop")).lower()
        if fit not in VALID_BROLL_FITS:
            raise ValueError(
                f"非法 broll_fit: item={item.get('id')} -> {fit!r}"
                "（只允许 crop / fit）"
            )
        try:
            fade = float(item.get("broll_fade", 0.3))
        except (TypeError, ValueError) as exc:
            raise ValueError(f"非法 broll_fade: item={item.get('id')}") from exc
        if fade < 0 or fade > 3:
            raise ValueError(f"broll_fade 必须在 0-3 秒之间：item={item.get('id')}")
        collected.append({
            "item": item,
            "path": resolve_broll_path(str(raw)),
            "fit": fit,
            "fade": fade,
        })
    return collected


def ensure_pip_assets(size: int, radius: int):
    # 圆角遮罩 + 「投影 + 细描边」外框：原色彩素材下白底人像窗需要一层柔和投影才不突兀
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    mask_path = CACHE_DIR / f"pip_mask_{size}.png"
    border_path = CACHE_DIR / f"pip_border_{size}_v3.png"

    if not mask_path.exists():
        mask = Image.new("L", (size, size), 0)
        draw = ImageDraw.Draw(mask)
        draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
        mask.save(mask_path)

    if not border_path.exists():
        pad = PIP_PAD
        b_size = size + pad * 2
        shadow = Image.new("RGBA", (b_size, b_size), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle(
            (pad, pad + 4, pad + size, pad + size + 4),
            radius=radius,
            fill=(0, 0, 0, 215),
        )
        shadow = shadow.filter(ImageFilter.GaussianBlur(11))
        # 投影只留在圆窗外圈：把人像窗内部挖空，否则会把原色彩人像压暗
        hole = Image.new("L", (b_size, b_size), 255)
        ImageDraw.Draw(hole).rounded_rectangle(
            (pad, pad, pad + size, pad + size), radius=radius, fill=0
        )
        shadow.putalpha(ImageChops.multiply(shadow.getchannel("A"), hole))
        border = Image.new("RGBA", (b_size, b_size), (0, 0, 0, 0))
        border.alpha_composite(shadow)
        draw = ImageDraw.Draw(border)
        draw.rounded_rectangle(
            (pad, pad, pad + size, pad + size),
            radius=radius,
            outline=(6, 182, 212, 230),
            width=3,
        )
        border.save(border_path)

    return mask_path, border_path


def compose(video_path: Path, output_path: Path):
    resolved_path = WORK_DIR / "storyboard.resolved.json"
    if not resolved_path.exists():
        print("缺少 work/storyboard.resolved.json，请先运行 02_preflight_render.mjs --render")
        sys.exit(1)

    board = read_json(resolved_path)
    cfg = read_json(CONFIG_PATH) if CONFIG_PATH.exists() else {}

    vid_w, vid_h, fps = probe_video(video_path)
    ratio = vid_w / 1080.0  # 自动等比兼容 1080p 与 4K 竖屏源片

    lay = cfg.get("layout_1080x1920", {})
    stage_x = int(lay.get("stage_x", 48) * ratio)
    stage_y = int(lay.get("stage_y", 180) * ratio)
    pip_size = int(lay.get("pip_size", 240) * ratio)
    pip_x = int(lay.get("pip_x", 48) * ratio)
    pip_y = int(lay.get("pip_y", 1130) * ratio)
    pip_radius = int(lay.get("pip_radius", 28) * ratio)

    # 人像裁切：优先用「中心点 + 边长」写法（不同视频机位差别很大，中心写法更直观）；
    # 老配置里的 x_ratio/y_ratio/w_ratio 仍然支持。
    crop_cfg = cfg.get("speaker_crop", {})
    if "center_x" in crop_cfg or "center_y" in crop_cfg:
        side = min(vid_w, int(vid_w * float(crop_cfg.get("size", 0.74))))
        cx = float(crop_cfg.get("center_x", 0.5)) * vid_w
        cy = float(crop_cfg.get("center_y", 0.5)) * vid_h
        crop_w = crop_h = side
        crop_x = max(0, min(vid_w - side, int(cx - side / 2)))
        crop_y = max(0, min(vid_h - side, int(cy - side / 2)))
    else:
        crop_w = min(vid_w, int(vid_w * float(crop_cfg.get("w_ratio", 0.72))))
        crop_h = min(vid_h, crop_w)
        crop_x = max(0, min(vid_w - crop_w, int(vid_w * float(crop_cfg.get("x_ratio", 0.14)))))
        crop_y = max(0, min(vid_h - crop_h, int(vid_h * float(crop_cfg.get("y_ratio", 0.12)))))
    print(f"人像裁切: {crop_w}x{crop_h} @ ({crop_x},{crop_y})  源 {vid_w}x{vid_h}")

    comp_cfg = cfg.get("compose", {})
    crf = str(comp_cfg.get("crf", 14))
    preset = str(comp_cfg.get("preset", "fast"))
    bg_alpha = float(comp_cfg.get("arch_backdrop_alpha", 0.86))

    items = board.get("items", [])
    arch_items = [it for it in items if it.get("mode") == "arch_pip"]
    try:
        broll_items = collect_broll_items(items)
    except ValueError as exc:
        print(f"B-roll 素材错误: {exc}")
        sys.exit(1)

    # 字幕禁飞区物理校验：动效底边（含 4K 等比放大）不得侵入 config 里的字幕区
    no_fly_y = int(lay.get("subtitle_no_fly_y", 1440) * ratio)
    for it in items:
        if it.get("mode") == "full":
            # 全屏切入镜头整幅盖住画面，不参与字幕禁飞区校验
            continue
        stage_h = STAGE_HEIGHTS.get(it.get("mode", "top_card"), STAGE_HEIGHTS["top_card"])
        bottom = stage_y + int(stage_h * ratio)
        if it.get("mode") == "arch_pip":
            bottom = max(bottom, pip_y + pip_size + 4)
        if bottom > no_fly_y:
            print(
                f"布局越界: {it.get('id')} 底边 y={bottom} 侵入字幕禁飞区 y>={no_fly_y}，"
                f"请调小 config.json 的 stage_y / pip_y / pip_size"
            )
            sys.exit(1)

    inputs = ["-i", str(video_path)]
    filters = []
    cur_v = "0:v"
    with_audio = has_audio_stream(video_path)

    # 复杂架构镜头：深黑暗房压暗背景 + 左下角（字幕区正上方）圆角人像小窗
    # v0.3: 使用独立深黑层 + 平滑淡入淡出（0.20s），彻底消除硬切闪烁
    if arch_items:
        mask_path, border_path = ensure_pip_assets(pip_size, pip_radius)
        mask_idx = input_index(inputs)
        inputs += ["-loop", "1", "-framerate", fps, "-i", str(mask_path)]
        border_idx = input_index(inputs)
        inputs += ["-i", str(border_path)]

        arch_enable = "+".join(
            f"between(t,{it['start_sec']:.2f},{it['end_sec']:.2f})" for it in arch_items
        )
        # 为背景压暗构建平滑 alpha 淡入淡出表达式（0.20s 过渡）
        fade_terms = []
        for it in arch_items:
            s = float(it["start_sec"])
            e = float(it["end_sec"])
            fd = min(0.20, max(0.05, (e - s) / 4.0))
            fade_terms.append(
                f"if(between(T,{s:.2f},{e:.2f}),"
                f"min(1,min((T-{s:.2f})/{fd:.2f},({e:.2f}-T)/{fd:.2f})),0)"
            )
        dim_expr = f"{bg_alpha:.2f}*min(1," + "+".join(fade_terms) + ")"

        filters.append("[0:v]split=2[bg_raw][pip_raw]")
        # 在 2x2 像素上算平滑 alpha 再瞬间放大，零性能损耗实现丝滑暗房淡入淡出
        filters.append(
            f"color=c=0x090D16:s=2x2:r={fps},format=rgba,"
            f"geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*{dim_expr}',"
            f"scale={vid_w}:{vid_h}:flags=neighbor[dim_layer]"
        )
        filters.append(
            f"[bg_raw][dim_layer]overlay=x=0:y=0:shortest=1:enable='{arch_enable}'[bg_dim]"
        )
        filters.append(
            f"[pip_raw]crop={crop_w}:{crop_h}:{crop_x}:{crop_y},"
            f"scale={pip_size}:{pip_size}:flags=lanczos,format=rgba[pip_rgba]"
        )
        filters.append(f"[{mask_idx}:v]format=gray[pip_alpha]")
        filters.append("[pip_rgba][pip_alpha]alphamerge=shortest=1[pip_round]")
        filters.append(
            f"[bg_dim][pip_round]overlay=x={pip_x}:y={pip_y}:enable='{arch_enable}':eof_action=pass[with_pip]"
        )
        filters.append(
            f"[with_pip][{border_idx}:v]overlay=x={pip_x - PIP_PAD}:y={pip_y - PIP_PAD}:enable='{arch_enable}':eof_action=repeat[base_ready]"
        )
        cur_v = "base_ready"

    # B-roll 先贴到舞台区域，再把 Remotion 透明 HUD 叠在它上面。
    # 视频只在这一层由 FFmpeg 解码/裁切，绝不进入 Remotion 逐帧渲染。
    for idx, meta in enumerate(broll_items, start=1):
        it = meta["item"]
        mode = it.get("mode", "top_card")
        stage_w = even(int(round(STAGE_DIMS[mode][0] * ratio)))
        stage_h = even(int(round(STAGE_DIMS[mode][1] * ratio)))
        radius = max(2, int(round(28 * ratio)))
        duration = float(it["duration_sec"])
        start = float(it["start_sec"])
        end = float(it["end_sec"])
        fade = min(meta["fade"], max(0.0, duration / 2))

        in_idx = input_index(inputs)
        inputs += ["-stream_loop", "-1", "-i", str(meta["path"])]
        mask_path = ensure_broll_mask(stage_w, stage_h, radius)
        mask_idx = input_index(inputs)
        inputs += ["-loop", "1", "-framerate", fps, "-i", str(mask_path)]

        broll_tag = f"broll_src{idx}"
        if meta["fit"] == "fit":
            fit_filter = (
                f"scale={stage_w}:{stage_h}:force_original_aspect_ratio=decrease,"
                f"pad={stage_w}:{stage_h}:(ow-iw)/2:(oh-ih)/2:color=0x0B1120"
            )
        else:
            fit_filter = (
                f"scale={stage_w}:{stage_h}:force_original_aspect_ratio=increase,"
                f"crop={stage_w}:{stage_h}"
            )

        chain = (
            f"[{in_idx}:v]trim=duration={duration:.3f},setpts=PTS-STARTPTS,"
            f"{fit_filter},fps={fps},format=rgba"
        )
        if fade > 0:
            chain += (
                f",fade=t=in:st=0:d={fade:.3f}:alpha=1"
                f",fade=t=out:st={max(0.0, duration - fade):.3f}:d={fade:.3f}:alpha=1"
            )
        chain += f",setpts=PTS+{start:.3f}/TB[{broll_tag}]"
        filters.append(chain)

        alpha_tag = f"broll_alpha{idx}"
        round_tag = f"broll_round{idx}"
        out_tag = f"broll_v{idx}"
        filters.append(f"[{mask_idx}:v]format=gray[{alpha_tag}]")
        filters.append(f"[{broll_tag}][{alpha_tag}]alphamerge=shortest=1[{round_tag}]")
        filters.append(
            f"[{cur_v}][{round_tag}]overlay=x={stage_x}:y={stage_y}:"
            f"enable='between(t,{start:.2f},{end:.2f})':eof_action=pass[{out_tag}]"
        )
        cur_v = out_tag

    # 叠放所有裁剪后的透明 ProRes 4444 动效短片
    for idx, it in enumerate(items, start=1):
        mov_path = Path(it["mov_path"])
        if not mov_path.is_absolute():
            mov_path = REPO_ROOT / mov_path
        if not mov_path.exists():
            print(f"缺少透明素材: {mov_path}，请先运行 02_preflight_render.mjs --render")
            sys.exit(1)

        in_idx = input_index(inputs)
        inputs += ["-i", str(mov_path)]

        ov_tag = f"ov{idx}"
        next_v = f"v{idx}"
        scale_filter = f",scale=iw*{ratio:.4f}:ih*{ratio:.4f}:flags=lanczos" if abs(ratio - 1.0) > 0.01 else ""
        is_full = it.get("mode") == "full"
        ox, oy = (0, 0) if is_full else (stage_x, stage_y)

        filters.append(f"[{in_idx}:v]setpts=PTS-STARTPTS+{it['start_sec']:.2f}/TB{scale_filter}[{ov_tag}]")
        filters.append(
            f"[{cur_v}][{ov_tag}]overlay=x={ox}:y={oy}:"
            f"enable='between(t,{it['start_sec']:.2f},{it['end_sec']:.2f})':eof_action=pass[{next_v}]"
        )
        cur_v = next_v

    audio_args = ["-map", "0:a", "-c:a", "copy"] if with_audio else ["-an"]
    if not with_audio:
        print("提示: 源片无音轨，输出将不含音频（开拍导出的口播底片通常自带音轨）")

    cmd = [
        "ffmpeg", "-y",
        *inputs,
        "-filter_complex", ";".join(filters),
        "-map", f"[{cur_v}]", *audio_args,
        "-c:v", "libx264", "-crf", crf, "-preset", preset,
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-movflags", "+faststart",
        str(output_path),
    ]

    print(f"开始 FFmpeg 准无损合成 ({len(items)} 个动效镜头，其中 {len(arch_items)} 个含左下角缩人像，"
          f"{len(broll_items)} 个含 B-roll)...")
    subprocess.run(cmd, check=True)
    print(f"合成完成 -> {output_path}")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("用法: python scripts/03_ffmpeg_compose.py <kaipai_rough.mp4> <output_for_kaipai.mp4>")
        sys.exit(1)
    compose(Path(sys.argv[1]), Path(sys.argv[2]))
