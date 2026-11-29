import json
import os
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

# 默认走国内镜像下载首次权重，下载一次后全程离线可用
os.environ.setdefault("HF_ENDPOINT", "https://hf-mirror.com")

REPO_ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = REPO_ROOT / "config.json"
WORK_DIR = REPO_ROOT / "work"


def load_wav_16k(wav_path: Path) -> np.ndarray:
    """自己读 16k 单声道 PCM，绕开 PyAV —— 新版 av 删了 faster-whisper 依赖的
    metadata_errors 参数，直接传 numpy 数组最稳（也少一层解码）。"""
    with wave.open(str(wav_path), "rb") as f:
        if f.getframerate() != 16000 or f.getnchannels() != 1 or f.getsampwidth() != 2:
            raise SystemExit(
                f"意外的 wav 格式: {f.getframerate()}Hz / {f.getnchannels()}ch / {f.getsampwidth()*8}bit"
            )
        raw = f.readframes(f.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def load_config():
    if CONFIG_PATH.exists():
        # utf-8-sig: 兼容带 BOM 的 config.json
        return json.loads(CONFIG_PATH.read_text(encoding="utf-8-sig")).get("asr", {})
    return {}


def extract_wav(video_path: Path, wav_path: Path):
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", str(video_path),
        "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le",
        str(wav_path),
    ]
    subprocess.run(cmd, check=True)


def split_segment_by_words(seg, max_sec: float, max_chars: int, pause_sec: float):
    words = list(seg.words or [])
    if not words:
        return [{"start": round(seg.start, 2), "end": round(seg.end, 2), "text": seg.text.strip()}]

    chunks = []
    cur_words = []
    for w in words:
        if not cur_words:
            cur_words.append(w)
            continue

        cur_text = "".join(x.word for x in cur_words).strip()
        cur_dur = w.end - cur_words[0].start
        gap = w.start - cur_words[-1].end

        if gap >= pause_sec or cur_dur > max_sec or len(cur_text) >= max_chars:
            chunks.append({
                "start": round(cur_words[0].start, 2),
                "end": round(cur_words[-1].end, 2),
                "text": cur_text,
            })
            cur_words = [w]
        else:
            cur_words.append(w)

    if cur_words:
        chunks.append({
            "start": round(cur_words[0].start, 2),
            "end": round(cur_words[-1].end, 2),
            "text": "".join(x.word for x in cur_words).strip(),
        })
    return chunks


def main():
    if len(sys.argv) < 2:
        print("用法: python scripts/01_local_asr.py <kaipai_rough.mp4> [model_size]")
        sys.exit(1)

    asr_cfg = load_config()
    video_path = Path(sys.argv[1])
    if not video_path.exists():
        print(f"找不到视频文件: {video_path}")
        sys.exit(1)

    model_size = sys.argv[2] if len(sys.argv) >= 3 else asr_cfg.get("model_size", "small")
    device = asr_cfg.get("device", "cpu")
    compute_type = asr_cfg.get("compute_type", "int8")
    max_sec = float(asr_cfg.get("max_seg_sec", 4.2))
    max_chars = int(asr_cfg.get("max_seg_chars", 22))
    pause_sec = float(asr_cfg.get("pause_split_sec", 0.35))
    merge_short_sec = float(asr_cfg.get("merge_short_sec", 0.0))
    # 默认留空 = 不加领域热词偏置；需要时再按当期题材填写。
    initial_prompt = asr_cfg.get("initial_prompt", "") or None
    # 可选：直接指向本地模型目录（离线机器 / HF 下载被限流时用）
    # 优先级：config.asr.model_path > work/models/<model_size> > HF 缓存 > 联网下载
    model_path = asr_cfg.get("model_path") or ""
    local_default = WORK_DIR / "models" / str(model_size)
    if not model_path and (local_default / "model.bin").exists():
        model_path = str(local_default)

    work_dir = WORK_DIR
    work_dir.mkdir(parents=True, exist_ok=True)
    wav_path = work_dir / "temp_asr.wav"

    print(f"[1/2] 抽取音频流: {video_path.name}")
    extract_wav(video_path, wav_path)

    print(f"[2/2] 本地 ASR 识别中 (faster-whisper {model_size}, {device}/{compute_type})...")
    if model_path:
        mp = Path(model_path)
        if not mp.exists():
            print(f"config 里的 asr.model_path 不存在: {mp}")
            sys.exit(1)
        print(f"[提示] 直接加载本地模型目录: {mp}")
        model = WhisperModel(str(mp), device=device, compute_type=compute_type)
    else:
        # 先只读本地缓存：权重已下过时不必联网校验，避免网络不通时卡在 huggingface 请求上
        try:
            model = WhisperModel(
                model_size, device=device, compute_type=compute_type, local_files_only=True
            )
        except Exception:
            print(f"[提示] 本地无 {model_size} 权重缓存，开始联网下载（走 {os.environ['HF_ENDPOINT']}）...")
            model = WhisperModel(model_size, device=device, compute_type=compute_type)
    audio = load_wav_16k(wav_path)
    segments, _ = model.transcribe(
        audio,
        language="zh",
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 280},
        word_timestamps=True,
        initial_prompt=initial_prompt,
    )

    output = []
    idx = 1
    for seg in segments:
        text = seg.text.strip()
        if not text:
            continue
        if (seg.end - seg.start) <= max_sec and len(text) <= max_chars:
            pieces = [{"start": round(seg.start, 2), "end": round(seg.end, 2), "text": text}]
        else:
            pieces = split_segment_by_words(seg, max_sec, max_chars, pause_sec)

        for p in pieces:
            if p["text"]:
                output.append({"id": f"S{idx:02d}", **p})
                idx += 1

    # 可选：把过短的碎片（如单独一个 "O"、半句尾字）并入前一句，避免分镜单引用到 0.2 秒的孤儿句
    if merge_short_sec > 0:
        merged = []
        for cur in output:
            if (
                merged
                and (cur["end"] - cur["start"]) < merge_short_sec
                and (cur["start"] - merged[-1]["end"]) < pause_sec
                and (cur["end"] - merged[-1]["start"]) <= max_sec * 1.4
            ):
                merged[-1]["end"] = cur["end"]
                merged[-1]["text"] = merged[-1]["text"] + cur["text"]
            else:
                merged.append(dict(cur))
        for i, seg in enumerate(merged, start=1):
            seg["id"] = f"S{i:02d}"
        dropped = len(output) - len(merged)
        output = merged
        print(f"[短句合并] 并入 {dropped} 条碎句，剩余 {len(output)} 条")

    out_json = work_dir / "asr_segments.json"
    out_json.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    wav_path.unlink(missing_ok=True)
    print(f"完成: 共切分 {len(output)} 条 2-4 秒短句 -> {out_json}")


if __name__ == "__main__":
    main()
