#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""纯标准库冒烟测试：配置、分镜示例、媒体 manifest 与 preflight 拦截。

在任意 CWD 下运行：
    python scripts/smoke_test.py

不依赖 faster-whisper / Pillow / Playwright / yt-dlp / Remotion 渲染；唯一的外部命令是
`node`，用于实际执行 02_preflight_render.mjs 的 --check 分支。
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
VALID_MODES = {"top_card", "arch_pip", "full"}
VALID_MEDIA_TYPES = {"image", "video"}
VALID_BROLL_FITS = {"crop", "fit"}
ITEM_ID_RE = re.compile(r"^[a-zA-Z0-9_-]+$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

CONFIG_PATH = REPO_ROOT / "config.json"
BOARD_PATHS = [
    REPO_ROOT / "work" / "storyboard.example.json",
    REPO_ROOT / "examples" / "suanli-storyboard.json",
]
MANIFEST_PATHS = [
    REPO_ROOT / "work" / "media_manifest.json",
    REPO_ROOT / "work" / "media_manifest.example.json",
]
PREFLIGHT = REPO_ROOT / "scripts" / "02_preflight_render.mjs"


class Checker:
    def __init__(self):
        self.failures = []

    def section(self, title):
        print(f"\n== {title} ==")

    def expect(self, condition, message):
        if condition:
            print(f"  [PASS] {message}")
        else:
            print(f"  [FAIL] {message}")
            self.failures.append(message)

    def finish(self):
        if self.failures:
            print(f"\n冒烟测试失败：{len(self.failures)} 项")
            for item in self.failures:
                print(f"  - {item}")
            return 1
        print("\n冒烟测试全部通过。")
        return 0


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def check_config(check: Checker):
    check.section("config.json")
    check.expect(CONFIG_PATH.is_file(), "config.json 存在")
    if not CONFIG_PATH.is_file():
        return
    try:
        cfg = read_json(CONFIG_PATH)
    except Exception as exc:  # noqa: BLE001 - 冒烟测试要给出可读失败原因
        check.expect(False, f"config.json 是合法 JSON（{exc}）")
        return
    check.expect(isinstance(cfg, dict), "config.json 顶层是对象")
    for key in ("asr", "speaker_crop", "layout_1080x1920", "compose"):
        check.expect(isinstance(cfg.get(key), dict), f"config.{key} 是对象")

    asr = cfg.get("asr", {})
    check.expect(isinstance(asr.get("initial_prompt"), str), "asr.initial_prompt 是字符串（默认可为空）")
    for key in ("model_size", "device", "compute_type"):
        check.expect(isinstance(asr.get(key), str) and bool(asr[key]), f"asr.{key} 是非空字符串")
    for key in ("max_seg_sec", "max_seg_chars", "pause_split_sec", "merge_short_sec"):
        check.expect(isinstance(asr.get(key), (int, float)), f"asr.{key} 是数字")

    crop = cfg.get("speaker_crop", {})
    for key in ("center_x", "center_y", "size"):
        value = crop.get(key)
        check.expect(
            isinstance(value, (int, float)) and 0 < float(value) <= 1,
            f"speaker_crop.{key} 在 (0, 1] 内",
        )

    layout = cfg.get("layout_1080x1920", {})
    for key in ("stage_x", "stage_y", "pip_size", "pip_x", "pip_y", "pip_radius", "subtitle_no_fly_y"):
        check.expect(isinstance(layout.get(key), int) and layout[key] >= 0, f"layout.{key} 是非负整数")

    compose = cfg.get("compose", {})
    check.expect(compose.get("crf") == 14, "compose.crf 锁死为 14")
    check.expect(isinstance(compose.get("preset"), str) and bool(compose["preset"]), "compose.preset 是非空字符串")


def check_board(check: Checker, path: Path):
    check.section(f"分镜结构：{path.relative_to(REPO_ROOT)}")
    check.expect(path.is_file(), "文件存在")
    if not path.is_file():
        return
    try:
        board = read_json(path)
    except Exception as exc:  # noqa: BLE001
        check.expect(False, f"是合法 JSON（{exc}）")
        return

    check.expect(isinstance(board, dict), "顶层是对象")
    check.expect(board.get("fps") == 30, "fps == 30")
    check.expect(isinstance(board.get("concurrency"), int) and board["concurrency"] > 0,
                 "concurrency 是正整数")
    items = board.get("items")
    check.expect(isinstance(items, list) and len(items) > 0, "items 是非空数组")
    if not isinstance(items, list):
        return

    seen = set()
    for index, item in enumerate(items):
        prefix = f"items[{index}]"
        check.expect(isinstance(item, dict), f"{prefix} 是对象")
        if not isinstance(item, dict):
            continue
        item_id = item.get("id")
        check.expect(isinstance(item_id, str) and bool(ITEM_ID_RE.fullmatch(item_id)),
                     f"{prefix}.id 合法（{item_id!r}）")
        check.expect(item_id not in seen, f"{prefix}.id 不重复")
        seen.add(item_id)
        check.expect(item.get("mode") in VALID_MODES,
                     f"{prefix}.mode 合法（{item.get('mode')!r}）")
        check.expect(isinstance(item.get("composition"), str) and bool(item["composition"]),
                     f"{prefix}.composition 是非空字符串")
        check.expect(isinstance(item.get("start_seg"), str) and bool(item["start_seg"]),
                     f"{prefix}.start_seg 是非空字符串")
        check.expect(isinstance(item.get("end_seg"), str) and bool(item["end_seg"]),
                     f"{prefix}.end_seg 是非空字符串")
        check.expect(isinstance(item.get("props"), dict), f"{prefix}.props 是对象")
        if "beats" in item:
            check.expect(
                isinstance(item["beats"], list) and all(isinstance(x, str) for x in item["beats"]),
                f"{prefix}.beats 是字符串数组",
            )
        if "broll_video" in item:
            broll = item["broll_video"]
            normalized = str(broll).replace("\\", "/")
            check.expect(isinstance(broll, str) and normalized.startswith("work/media/"),
                         f"{prefix}.broll_video 指向 work/media/")
            check.expect(item.get("mode") in {"top_card", "arch_pip"},
                         f"{prefix}.broll_video 仅用于 top_card / arch_pip")
            check.expect(item.get("broll_fit", "crop") in VALID_BROLL_FITS,
                         f"{prefix}.broll_fit 合法（crop / fit）")
            fade = item.get("broll_fade", 0.3)
            check.expect(isinstance(fade, (int, float)) and 0 <= float(fade) <= 3,
                         f"{prefix}.broll_fade 在 0-3 秒内")
        if item.get("composition") == "NewsSpotlight" and isinstance(item.get("props"), dict):
            check.expect(isinstance(item["props"].get("src"), str) and bool(item["props"]["src"]),
                         f"{prefix}.NewsSpotlight 提供 src")


def check_manifest(check: Checker):
    path = next((candidate for candidate in MANIFEST_PATHS if candidate.exists()), None)
    check.section("media_manifest 结构")
    check.expect(path is not None, "存在 media_manifest.json 或 media_manifest.example.json")
    if path is None:
        return
    check.expect(True, f"使用 {path.relative_to(REPO_ROOT)}")
    try:
        manifest = read_json(path)
    except Exception as exc:  # noqa: BLE001
        check.expect(False, f"是合法 JSON（{exc}）")
        return
    check.expect(isinstance(manifest, dict), "顶层是对象")
    check.expect(manifest.get("version") == 1, "version == 1")
    items = manifest.get("items")
    check.expect(isinstance(items, list), "items 是数组")
    if not isinstance(items, list):
        return

    seen = set()
    for index, entry in enumerate(items):
        prefix = f"media[{index}]"
        check.expect(isinstance(entry, dict), f"{prefix} 是对象")
        if not isinstance(entry, dict):
            continue
        item_id = entry.get("id")
        check.expect(isinstance(item_id, str) and bool(ITEM_ID_RE.fullmatch(item_id)),
                     f"{prefix}.id 合法（{item_id!r}）")
        check.expect(item_id not in seen, f"{prefix}.id 不重复")
        seen.add(item_id)
        check.expect(entry.get("type") in VALID_MEDIA_TYPES,
                     f"{prefix}.type 合法（{entry.get('type')!r}）")
        for key in ("source_name", "source_url", "publish_date", "local_path"):
            check.expect(isinstance(entry.get(key), str), f"{prefix}.{key} 是字符串")
        local_path = str(entry.get("local_path", "")).replace("\\", "/")
        check.expect(local_path.startswith("work/media/"), f"{prefix}.local_path 位于 work/media/")
        publish_date = entry.get("publish_date", "")
        check.expect(not publish_date or bool(DATE_RE.fullmatch(str(publish_date))),
                     f"{prefix}.publish_date 是 YYYY-MM-DD 或空")


def run_preflight(board_path: Path, timeout=60):
    node = os.environ.get("NODE_BIN") or shutil.which("node")
    if not node:
        return None, "找不到 node，请安装 Node.js 或设置 NODE_BIN"
    try:
        proc = subprocess.run(
            [node, str(PREFLIGHT), "--check", "--storyboard", str(board_path)],
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
        )
    except Exception as exc:  # noqa: BLE001
        return None, f"执行 preflight 失败：{exc}"
    return proc, ""


def check_preflight_invalid_id(check: Checker):
    check.section("preflight 对非法 item.id 的拦截")
    check.expect(PREFLIGHT.is_file(), "02_preflight_render.mjs 存在")

    invalid_board = {
        "fps": 30,
        "items": [
            {
                "id": "../evil",
                "mode": "top_card",
                "composition": "MetricImpact",
                "start_seg": "S01",
                "end_seg": "S02",
                "props": {},
            }
        ],
    }
    with tempfile.TemporaryDirectory(prefix="koubo-smoke-") as td:
        bad_path = Path(td) / "storyboard.invalid.json"
        bad_path.write_text(json.dumps(invalid_board, ensure_ascii=False), encoding="utf-8")
        proc, error = run_preflight(bad_path)

        if proc is None:
            check.expect(False, error)
            return

        output = f"{proc.stdout}\n{proc.stderr}"
        check.expect(proc.returncode != 0, "非法 id 返回非零退出码")
        check.expect("非法 item.id" in output, "错误信息包含「非法 item.id」")
        check.expect("../evil" in output, "错误信息回显非法 id，便于定位")

    # 正向对照：真实示例必须能通过 --check，避免把校验写成一律拒绝。
    proc, error = run_preflight(BOARD_PATHS[0])
    if proc is None:
        check.expect(False, error)
    else:
        check.expect(proc.returncode == 0, "合法示例通过 --check")
        check.expect("结构合法" in proc.stdout, "合法示例输出「结构合法」")


def check_preflight_broll_guard(check: Checker):
    check.section("preflight 对非法 B-roll 的拦截")
    invalid_board = {
        "fps": 30,
        "items": [
            {
                "id": "bad_broll",
                "mode": "full",
                "composition": "BrollHud",
                "start_seg": "S01",
                "end_seg": "S02",
                "broll_video": "work/media/clip.mp4",
                "props": {},
            }
        ],
    }
    with tempfile.TemporaryDirectory(prefix="koubo-smoke-broll-") as td:
        bad_path = Path(td) / "storyboard.broll.json"
        bad_path.write_text(json.dumps(invalid_board, ensure_ascii=False), encoding="utf-8")
        proc, error = run_preflight(bad_path)
        if proc is None:
            check.expect(False, error)
            return
        output = f"{proc.stdout}\n{proc.stderr}"
        check.expect(proc.returncode != 0, "full 模式 + broll_video 返回非零退出码")
        check.expect("broll_video 只支持" in output, "错误信息说明 B-roll 版式限制")


def main() -> int:
    check = Checker()
    check_config(check)
    for path in BOARD_PATHS:
        check_board(check, path)
    check_manifest(check)
    check_preflight_invalid_id(check)
    check_preflight_broll_guard(check)
    return check.finish()


if __name__ == "__main__":
    sys.exit(main())
