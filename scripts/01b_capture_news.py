#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""抓取新闻网页高清截图，并登记到 work/media_manifest.json。

Playwright 是可选依赖；未安装时只打印安装命令，不影响纯 MG 管线。

用法:
    python scripts/01b_capture_news.py --url "https://example.com/news" \
        --selector "article" --source-name "学习时报" --date 2025-11-25
    python scripts/01b_capture_news.py --url "https://..." --out work/media/news_001.png
"""
import argparse
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from media_manifest import MEDIA_DIR, REPO_ROOT, repo_relative, safe_stem, upsert_entry  # noqa: E402

INSTALL_HINT = "pip install playwright && playwright install chromium"


def resolve_out(raw: str) -> Path:
    path = Path(raw).expanduser()
    if not path.is_absolute():
        path = REPO_ROOT / path
    return path.resolve()


def default_out() -> Path:
    from datetime import datetime

    return MEDIA_DIR / f"news_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"


def capture(args) -> Path:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise RuntimeError(
            f"未安装 Playwright（{exc}）。请先执行：{INSTALL_HINT}"
        ) from exc

    out = resolve_out(args.out) if args.out else default_out()
    out.parent.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        context = browser.new_context(
            viewport={"width": 1440, "height": 1200},
            device_scale_factor=2,  # 2x 高清截图，方便放大后仍清晰
        )
        page = context.new_page()
        page.goto(args.url, wait_until="domcontentloaded", timeout=args.timeout)
        page.wait_for_timeout(args.wait)

        if args.selector:
            target = page.locator(args.selector).first
            target.wait_for(state="visible", timeout=args.timeout)
            target.screenshot(path=str(out))
        else:
            page.screenshot(path=str(out), full_page=args.full_page)

        context.close()
        browser.close()

    return out


def main() -> int:
    ap = argparse.ArgumentParser(description="抓取新闻网页高清截图并写入 media_manifest.json")
    ap.add_argument("--url", required=True, help="新闻网页 URL")
    ap.add_argument("--selector", default="", help="只截取该 CSS 选择器命中的元素；省略则截视口/整页")
    ap.add_argument("--out", default="", help="输出 PNG 路径，默认 work/media/news_<时间戳>.png")
    ap.add_argument("--source-name", default="", help="来源名称，默认取域名")
    ap.add_argument("--date", default="", help="发布日期 YYYY-MM-DD，默认今天")
    ap.add_argument("--id", default="", help="素材 id，默认取输出文件名")
    ap.add_argument("--wait", type=int, default=1500, help="页面加载后额外等待毫秒数")
    ap.add_argument("--timeout", type=int, default=45000, help="导航/元素等待超时毫秒数")
    ap.add_argument("--full-page", action="store_true", help="无 selector 时截整页（默认只截 1440×1200 视口）")
    args = ap.parse_args()

    try:
        out = capture(args)
    except RuntimeError as exc:
        print(f"[跳过] {exc}")
        return 1
    except Exception as exc:  # noqa: BLE001 - 给用户可读错误，而不是整段 traceback
        message = str(exc)
        if "Executable doesn't exist" in message or "playwright install" in message:
            print(f"[跳过] Playwright 浏览器未安装。请先执行：{INSTALL_HINT}")
        else:
            print(f"[失败] 新闻截图抓取失败：{message}")
        return 1

    source_name = args.source_name or urlparse(args.url).netloc or "news"
    entry = {
        "id": args.id or safe_stem(out),
        "type": "image",
        "source_name": source_name,
        "source_url": args.url,
        "publish_date": args.date or date.today().isoformat(),
        "local_path": repo_relative(out),
    }
    try:
        upsert_entry(entry)
    except ValueError as exc:
        print(f"[失败] 截图已保存到 {out}，但 manifest 写入失败：{exc}")
        return 1

    print(f"截图完成 -> {out}")
    print(f"已登记素材: {entry['id']} ({entry['local_path']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
