#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""裁切新闻/B-roll 视频片段：URL 走 yt-dlp（可选），本地文件直接读。

输出统一为 30fps、静音、H.264 MP4，落到 work/media/ 并登记 media_manifest.json。

用法:
    python scripts/01c_fetch_clip.py "https://www.youtube.com/watch?v=..." --start 12 --end 27
    python scripts/01c_fetch_clip.py "D:/素材/发布会.mp4" --start 3.5 --end 9 --source-name "发布会"
"""
import argparse
import shutil
import subprocess
import sys
import tempfile
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlparse

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from media_manifest import MEDIA_DIR, REPO_ROOT, repo_relative, safe_stem, upsert_entry  # noqa: E402

INSTALL_HINT = "pip install yt-dlp"


def resolve_out(raw: str) -> Path:
    path = Path(raw).expanduser()
    if not path.is_absolute():
        path = REPO_ROOT / path
    return path.resolve()


def is_remote(source: str) -> bool:
    return urlparse(source).scheme in {"http", "https"}


def download_remote(url: str, target_dir: Path) -> Path:
    try:
        import yt_dlp
    except ImportError as exc:
        raise RuntimeError(f"未安装 yt-dlp（{exc}）。请先执行：{INSTALL_HINT}") from exc

    outtmpl = str(target_dir / "source.%(ext)s")
    opts = {
        "outtmpl": outtmpl,
        "format": "bv*[height<=1080]+ba/b[height<=1080]/b",
        "merge_output_format": "mp4",
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "retries": 3,
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        prepared = Path(ydl.prepare_filename(info))
    if prepared.exists():
        return prepared
    candidates = [
        p for p in sorted(target_dir.glob("source.*"))
        if p.is_file() and p.suffix.lower() not in {".part", ".ytdl"}
    ]
    if not candidates:
        raise RuntimeError("yt-dlp 下载结束，但临时目录里找不到视频文件")
    return candidates[0]


def trim_clip(source: Path, out: Path, start: float, end: float | None) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(source)]
    if start > 0:
        cmd += ["-ss", f"{start:.3f}"]
    if end is not None:
        cmd += ["-t", f"{max(0.01, end - start):.3f}"]
    # -an 丢掉 B-roll 原声；fps=30 统一时间基准；宽高取偶数，避免 yuv420p 编码失败。
    cmd += [
        "-an",
        "-vf", "fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(out),
    ]
    subprocess.run(cmd, check=True)


def main() -> int:
    ap = argparse.ArgumentParser(description="裁切 B-roll 视频并写入 media_manifest.json")
    ap.add_argument("source", help="视频 URL，或本地视频文件路径")
    ap.add_argument("--start", type=float, default=0.0, help="起始秒数，默认 0")
    ap.add_argument("--end", type=float, default=None, help="结束秒数；省略则保留到片尾")
    ap.add_argument("--out", default="", help="输出 MP4 路径，默认 work/media/clip_<时间戳>.mp4")
    ap.add_argument("--source-name", default="", help="来源名称，默认取域名/文件名")
    ap.add_argument("--date", default="", help="发布日期 YYYY-MM-DD，默认今天")
    ap.add_argument("--id", default="", help="素材 id，默认取输出文件名")
    args = ap.parse_args()

    start = max(0.0, float(args.start))
    end = None if args.end is None else float(args.end)
    if end is not None and end <= start:
        print(f"[失败] --end ({end}) 必须大于 --start ({start})")
        return 1
    if shutil.which("ffmpeg") is None:
        print("[失败] 找不到 ffmpeg，请先安装并加入 PATH")
        return 1

    source_label = args.source
    remote = is_remote(args.source)
    if not remote:
        local_source = Path(args.source).expanduser()
        if not local_source.exists():
            print(f"[失败] 找不到本地视频：{local_source}")
            return 1

    out = resolve_out(args.out) if args.out else (
        MEDIA_DIR / f"clip_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp4"
    )
    if out.suffix.lower() != ".mp4":
        out = out.with_suffix(".mp4")

    try:
        with tempfile.TemporaryDirectory(prefix="koubo-broll-") as td:
            if remote:
                source_path = download_remote(args.source, Path(td))
            else:
                source_path = local_source.resolve()
            suffix = f"-{end:.2f}s" if end is not None else " 到片尾"
            print(f"[1/2] 裁切 {source_path.name} -> {start:.2f}s{suffix}")
            trim_clip(source_path, out, start, end)
    except RuntimeError as exc:
        print(f"[跳过] {exc}")
        return 1
    except subprocess.CalledProcessError as exc:
        print(f"[失败] FFmpeg 裁切失败（退出码 {exc.returncode}）")
        return 1
    except Exception as exc:  # noqa: BLE001
        print(f"[失败] 视频裁切失败：{exc}")
        return 1

    source_name = args.source_name or (
        urlparse(args.source).netloc if remote else safe_stem(Path(args.source))
    )
    entry = {
        "id": args.id or safe_stem(out),
        "type": "video",
        "source_name": source_name,
        "source_url": source_label if remote else "",
        "publish_date": args.date or date.today().isoformat(),
        "local_path": repo_relative(out),
    }
    try:
        upsert_entry(entry)
    except ValueError as exc:
        print(f"[失败] 视频已保存到 {out}，但 manifest 写入失败：{exc}")
        return 1

    print(f"[2/2] 片段完成 -> {out}")
    print(f"已登记素材: {entry['id']} ({entry['local_path']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
