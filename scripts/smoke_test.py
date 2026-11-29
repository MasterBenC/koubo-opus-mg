#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""纯标准库冒烟测试：配置、分镜示例与 preflight 非法 id 拦截。

在任意 CWD 下运行：
    python scripts/smoke_test.py

不依赖 faster-whisper / Pillow / Remotion 渲染；唯一的外部命令是 `node`，
用于实际执行 02_preflight_render.mjs 的 --check 分支。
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
ITEM_ID_RE = re.compile(r"^[a-zA-Z0-9_-]+$")

CONFIG_PATH = REPO_ROOT / "config.json"
BOARD_PATHS = [
    REPO_ROOT / "work" / "storyboard.example.json",
    REPO_ROOT / "examples" / "suanli-storyboard.json",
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


def main() -> int:
    check = Checker()
    check_config(check)
    for path in BOARD_PATHS:
        check_board(check, path)
    check_preflight_invalid_id(check)
    return check.finish()


if __name__ == "__main__":
    sys.exit(main())
