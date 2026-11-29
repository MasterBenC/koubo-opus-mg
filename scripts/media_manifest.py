# -*- coding: utf-8 -*-
"""work/media_manifest.json 的读写与规范化。

清单结构（兼容旧的无版本裸数组）：
{
  "version": 1,
  "items": [
    {
      "id": "news_001",
      "type": "image",
      "source_name": "学习时报",
      "source_url": "https://...",
      "publish_date": "2025-11-25",
      "local_path": "work/media/news_001.png"
    }
  ]
}

所有 local_path 统一保存为相对仓库根目录的 POSIX 路径，方便跨平台。
"""
import json
import re
from datetime import date
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
WORK_DIR = REPO_ROOT / "work"
MEDIA_DIR = WORK_DIR / "media"
MANIFEST_PATH = WORK_DIR / "media_manifest.json"
VALID_TYPES = {"image", "video"}
ID_RE = re.compile(r"^[a-zA-Z0-9_-]+$")


def load_manifest(path: Path = MANIFEST_PATH) -> dict:
    if not path.exists():
        return {"version": 1, "items": []}
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if isinstance(data, list):  # 兼容手写的裸数组
        return {"version": 1, "items": data}
    if not isinstance(data, dict) or not isinstance(data.get("items"), list):
        raise ValueError(f"{path} 必须是对象且包含 items 数组")
    return data


def save_manifest(manifest: dict, path: Path = MANIFEST_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {"version": 1, "items": manifest.get("items", [])}
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def validate_entry(entry: dict) -> dict:
    required = ("id", "type", "source_name", "source_url", "publish_date", "local_path")
    missing = [key for key in required if key not in entry]
    if missing:
        raise ValueError(f"素材条目缺少字段: {', '.join(missing)}")
    if not isinstance(entry["id"], str) or not ID_RE.fullmatch(entry["id"]):
        raise ValueError(f"非法素材 id: {entry['id']!r}（只允许字母、数字、下划线和短横线）")
    if entry["type"] not in VALID_TYPES:
        raise ValueError(f"非法素材 type: {entry['type']!r}（只允许 image / video）")
    for key in ("source_name", "source_url", "publish_date", "local_path"):
        if not isinstance(entry[key], str):
            raise ValueError(f"素材字段 {key} 必须是字符串")
    return entry


def upsert_entry(entry: dict, path: Path = MANIFEST_PATH) -> dict:
    """按 id 或相同 local_path 更新，不存在则追加。"""
    entry = validate_entry(entry)
    manifest = load_manifest(path)
    items = manifest["items"]
    replaced = False
    for index, current in enumerate(items):
        if current.get("id") == entry["id"] or current.get("local_path") == entry["local_path"]:
            items[index] = entry
            replaced = True
            break
    if not replaced:
        items.append(entry)
    items.sort(key=lambda item: str(item.get("id", "")))
    save_manifest(manifest, path)
    return entry


def repo_relative(path: Path) -> str:
    resolved = path.resolve()
    try:
        return resolved.relative_to(REPO_ROOT).as_posix()
    except ValueError:
        return resolved.as_posix()


def default_id(prefix: str) -> str:
    stamp = date.today().strftime("%Y%m%d")
    return f"{prefix}_{stamp}"


def safe_stem(path: Path) -> str:
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", path.stem).strip("_")
    return stem or "media"
