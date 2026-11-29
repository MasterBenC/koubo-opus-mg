# -*- coding: utf-8 -*-
"""用视觉模型量出「人脸在竖屏口播画面里的位置」，直接写成 speaker_crop 配置。

机位因人而异，手写 center_x/center_y 十次有八次裁到头顶或肩膀；这个脚本让多模态模型
看一眼真实帧，返回 头部中心（占比）+ 头高（占比），再换算成中心点裁切参数。

视觉命令优先取 --vision-cmd，其次取环境变量 VISION_CLI。未配置、路径不存在或调用失败时，
脚本会保留抽帧图片并打印手动修改 config.json 的指引，不会抛异常。

用法:
    python scripts/04_face_hint.py "<口播视频.mp4>"
    python scripts/04_face_hint.py "<口播视频.mp4>" --vision-cmd "<视觉CLI>" --write
    python scripts/04_face_hint.py "<口播视频.mp4>" --at 30 --write      # 直接写回 config.json
    python scripts/04_face_hint.py "<口播视频.mp4>" --json               # 只打印建议

VISION_CLI 示例:
    set VISION_CLI=C:\\path\\to\\vision-cli.exe
    export VISION_CLI="python /path/to/ask.py"
"""
import argparse
import json
import os
import shlex
import shutil
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = REPO_ROOT / "config.json"
WORK_DIR = REPO_ROOT / "work"
DEFAULT_FRAME_PATH = WORK_DIR / "face_hint_frame.jpg"

PROMPT = (
    "这是一帧竖屏口播视频（9:16）。画面里只有一个人。"
    "请只输出一行 JSON，不要解释、不要代码块："
    '{"cx": 头部中心横向位置占画面宽度的比例(0-1), '
    '"cy": 头部中心纵向位置占画面高度的比例(0-1), '
    '"head_h": 从头顶到下巴占画面高度的比例(0-1)}'
)


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def extract_frame(video: Path, at: float, out: Path):
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{at:.2f}", "-i", str(video),
         "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "3", str(out)],
        check=True,
    )


def resolve_vision_command(raw: str):
    """把 --vision-cmd / VISION_CLI 解析成 argv；不可用时返回 None。

    支持三种写法：
      1. 绝对/相对可执行文件或 .py 脚本路径；
      2. 带参数的命令字符串（"python /path/ask.py"）；
      3. PATH 上的命令名（"vision-ask"）。
    """
    raw = (raw or "").strip()
    if not raw:
        return None

    expanded = os.path.expandvars(os.path.expanduser(raw))
    direct = Path(expanded.strip('"').strip("'"))
    if direct.is_file():
        if direct.suffix.lower() == ".py":
            return [sys.executable, str(direct)]
        return [str(direct)]

    try:
        parts = shlex.split(raw, posix=(os.name != "nt"))
    except ValueError:
        return None
    parts = [p.strip('"').strip("'") for p in parts if p.strip()]
    if not parts:
        return None

    first = parts[0]
    executable = shutil.which(first)
    if executable is None:
        candidate = Path(os.path.expandvars(os.path.expanduser(first)))
        if not candidate.is_file():
            return None
        executable = str(candidate)

    if Path(executable).suffix.lower() == ".py":
        return [sys.executable, executable, *parts[1:]]
    return [executable, *parts[1:]]


def print_manual_guide(frame: Path, at: float, reason: str) -> None:
    print(f"\n[未自动测量] {reason}")
    print(f"已抽取视频帧（t={at:.2f}s）：{frame}")
    print(f"请打开这张图片，按头部中心在画面中的占比，手动修改 {CONFIG_PATH} 的 speaker_crop：")
    print(json.dumps({"speaker_crop": {"center_x": 0.5, "center_y": 0.42, "size": 0.7}},
                     ensure_ascii=False, indent=2))
    print("字段说明：center_x / center_y 是头部中心占画面宽度 / 高度的比例（0-1）；")
    print("          size 是裁切边长占画面宽度的比例（建议 0.35-0.95）。")
    print("          每 0.01 的 center_y 约等于 1080×1920 画面上的 19px。")
    print("\n配置视觉命令后可自动测量（二选一）：")
    print('  python scripts/04_face_hint.py "<视频>" --vision-cmd "<视觉CLI>"')
    print('  set VISION_CLI="<视觉CLI>"   # PowerShell: $env:VISION_CLI="<视觉CLI>"')
    print("修改完 config.json 后重跑 03_ffmpeg_compose.py 即可生效，无需重渲动效。")
    print("脚本已退出，请按上面的指引手动处理。")


def parse_numbers(text: str) -> dict:
    import re
    m = re.search(r"\{[^{}]*\}", text.replace("\n", " "))
    if not m:
        raise ValueError(f"模型没有返回可解析的 JSON：{text[:200]}")
    raw = json.loads(m.group(0))
    out = {}
    for k in ("cx", "cy", "head_h"):
        v = float(raw[k])
        if v > 1.5:  # 模型偶尔给百分数
            v /= 100.0
        out[k] = round(v, 3)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description="量出竖屏口播的人脸位置并生成 speaker_crop")
    ap.add_argument("video")
    ap.add_argument("--at", type=float, default=None, help="抽帧秒数，默认取视频 30%% 处")
    ap.add_argument("--write", action="store_true", help="把结果写进 config.json 的 speaker_crop")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--model", default="")
    ap.add_argument("--vision-cmd", default="", help="视觉 CLI 命令；也可用环境变量 VISION_CLI")
    ap.add_argument("--frame-out", default=str(DEFAULT_FRAME_PATH),
                    help=f"抽帧保存路径，默认 {DEFAULT_FRAME_PATH}")
    args = ap.parse_args()

    video = Path(args.video).expanduser()
    if not video.exists():
        raise SystemExit(f"找不到视频: {video}")

    at = args.at
    if at is None:
        dur = float(subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=nw=1:nk=1", str(video)], text=True).strip() or 0)
        at = round(dur * 0.3, 2) if dur else 1.0

    frame = Path(args.frame_out).expanduser()
    if not frame.is_absolute():
        frame = (REPO_ROOT / frame).resolve()
    extract_frame(video, at, frame)

    raw_command = args.vision_cmd or os.environ.get("VISION_CLI", "")
    vision_cmd = resolve_vision_command(raw_command)
    if not raw_command.strip():
        print_manual_guide(frame, at, "未配置视觉命令（--vision-cmd 或环境变量 VISION_CLI）")
        return 0
    if not vision_cmd:
        print_manual_guide(frame, at, f"视觉命令不可用或路径不存在：{raw_command}")
        return 0

    cmd = [*vision_cmd, str(frame), "-p", PROMPT, "--max-tokens", "300"]
    if args.model:
        cmd += ["--model", args.model]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        print(proc.stderr.strip()[:500], file=sys.stderr)
        print_manual_guide(frame, at, f"视觉命令调用失败（退出码 {proc.returncode}）")
        return 1

    try:
        got = parse_numbers(proc.stdout.strip())
    except (ValueError, KeyError, json.JSONDecodeError) as exc:
        print(f"模型输出无法解析: {exc}", file=sys.stderr)
        print_manual_guide(frame, at, "视觉模型返回格式不符合预期")
        return 1

    # 裁切边长：头高的 1.9 倍（含下巴到肩），夹在 0.35–0.95 画面宽之间；
    # 中心略微下移，避免把眼睛顶到圆窗上沿。
    size = max(0.35, min(0.95, got["head_h"] * 1.9 * (1920 / 1080) * 1080 / 1080))
    hint = {
        "center_x": got["cx"],
        "center_y": round(min(0.95, got["cy"]), 3),
        "size": round(size, 3),
    }
    payload = {"frame_at_sec": at, "frame_path": str(frame), "model_said": got,
               "speaker_crop": hint,
               "note": "size 是占画面宽度的比例；center_* 是占比。机器换了机位就重跑本脚本。"}

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=1))
    else:
        print(f"抽帧 t={at}s -> {frame}")
        print(f"模型读到 cx={got['cx']} cy={got['cy']} head_h={got['head_h']}")
        print("建议写进 config.json：")
        print(json.dumps({"speaker_crop": hint}, ensure_ascii=False, indent=2))

    if args.write:
        cfg = read_json(CONFIG_PATH) if CONFIG_PATH.exists() else {}
        cfg["speaker_crop"] = {**hint, "comment": "04_face_hint.py 用视觉模型量出来的，换机位重跑"}
        CONFIG_PATH.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\n已写入 {CONFIG_PATH}（重跑 03_ffmpeg_compose.py 即可生效，无需重渲动效）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
