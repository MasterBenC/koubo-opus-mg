# -*- coding: utf-8 -*-
"""用视觉模型量出「人脸在竖屏口播画面里的位置」，直接写成 speaker_crop 配置。

机位因人而异，手写 x_ratio/y_ratio 十次有八次裁到头顶或肩膀；这个脚本让多模态模型
看一眼真实帧，返回 头部中心（占比）+ 头高（占比），再换算成中心点裁切参数。

用法:
    python scripts/04_face_hint.py "<口播视频.mp4>"
    python scripts/04_face_hint.py "<口播视频.mp4>" --at 30 --write      # 直接写回 config.json
    python scripts/04_face_hint.py "<口播视频.mp4>" --json               # 只打印建议
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

VISION = Path.home() / ".agents" / "skills" / "vision-ask" / "scripts" / "ask.py"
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
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{at:.2f}", "-i", str(video),
         "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "3", str(out)],
        check=True,
    )


def parse_numbers(text: str) -> dict:
    import re
    m = re.search(r"\{[^{}]*\}", text.replace("\n", " "))
    if not m:
        raise SystemExit(f"模型没有返回可解析的 JSON：{text[:200]}")
    raw = json.loads(m.group(0))
    out = {}
    for k in ("cx", "cy", "head_h"):
        v = float(raw[k])
        if v > 1.5:  # 模型偶尔给百分数
            v /= 100.0
        out[k] = round(v, 3)
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--at", type=float, default=None, help="抽帧秒数，默认取视频 30%% 处")
    ap.add_argument("--write", action="store_true", help="把结果写进 config.json 的 speaker_crop")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--model", default="")
    args = ap.parse_args()

    video = Path(args.video)
    if not video.exists():
        raise SystemExit(f"找不到视频: {video}")
    if not VISION.exists():
        raise SystemExit(f"缺少 vision-ask：{VISION}")

    at = args.at
    if at is None:
        dur = float(subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=nw=1:nk=1", str(video)], text=True).strip() or 0)
        at = round(dur * 0.3, 2) if dur else 1.0

    with tempfile.TemporaryDirectory() as td:
        frame = Path(td) / "frame.jpg"
        extract_frame(video, at, frame)
        cmd = [sys.executable, "-u", str(VISION), str(frame), "-p", PROMPT, "--max-tokens", "300"]
        if args.model:
            cmd += ["--model", args.model]
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        print(proc.stderr.strip()[:500], file=sys.stderr)
        raise SystemExit("视觉模型调用失败")

    got = parse_numbers(proc.stdout.strip())
    # 裁切边长：头高的 1.9 倍（含下巴到肩），夹在 0.35–0.95 画面宽之间；
    # 中心略微下移，避免把眼睛顶到圆窗上沿。
    size = max(0.35, min(0.95, got["head_h"] * 1.9 * (1920 / 1080) * 1080 / 1080))
    hint = {
        "center_x": got["cx"],
        "center_y": round(min(0.95, got["cy"]), 3),
        "size": round(size, 3),
    }
    payload = {"frame_at_sec": at, "model_said": got, "speaker_crop": hint,
               "note": "size 是占画面宽度的比例；center_* 是占比。机器换了机位就重跑本脚本。"}

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=1))
    else:
        print(f"抽帧 t={at}s  模型读到 cx={got['cx']} cy={got['cy']} head_h={got['head_h']}")
        print("建议写进 config.json：")
        print(json.dumps({"speaker_crop": hint}, ensure_ascii=False, indent=2))

    if args.write:
        cfg_path = Path("config.json")
        cfg = read_json(cfg_path) if cfg_path.exists() else {}
        cfg["speaker_crop"] = {**hint, "comment": "04_face_hint.py 用视觉模型量出来的，换机位重跑"}
        cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\n已写入 {cfg_path}（重跑 03_ffmpeg_compose.py 即可生效，无需重渲动效）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
