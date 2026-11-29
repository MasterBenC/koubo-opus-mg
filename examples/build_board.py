import json
from pathlib import Path

seg = json.loads(Path("work/asr_segments_novad.json").read_text(encoding="utf-8"))

# 1) 补回 faster-whisper 整段解码时漏掉的一句（119.5–125.5，音频里确实有）
extra = [
    {"start": 119.52, "end": 121.34, "text": "但我们要是跑不出商业闭环,"},
    {"start": 121.36, "end": 122.34, "text": "建机房的钱,"},
    {"start": 122.38, "end": 123.34, "text": "买卡的钱,"},
    {"start": 123.38, "end": 124.34, "text": "养设备的钱,"},
    {"start": 124.36, "end": 125.50, "text": "全都收不回来,"},
]
out = []
inserted = False
for s in seg:
    out.append(dict(s))
    if not inserted and s["text"].startswith("融资利息秒秒钟"):
        out.extend(extra)
        inserted = True
assert inserted, "没找到插入点"

# 2) 把包含「基建时代 / 算力时代」的那句拆成两拍，让金句卡三行各有独立锚点
out2 = []
for s in out:
    if s["text"].startswith("见起来就是政绩"):
        out2.append({**s, "end": 183.50, "text": "见起来就是政绩,"})
        out2.append({**s, "start": 183.50, "text": "算力时代,用起来才是资产,"})
    elif s["text"].startswith("企业拿来用"):
        out2.append({**s, "end": 64.20, "text": "企业拿来用,改造成本高的离谱,"})
        out2.append({**s, "start": 64.20, "text": "谁敢接这个盘?"})
    else:
        out2.append(s)

for i, s in enumerate(out2, 1):
    s["id"] = f"S{i:02d}"
Path("work/asr_segments.json").write_text(
    json.dumps(out2, ensure_ascii=False, indent=2), encoding="utf-8"
)

by_prefix = {}
for s in out2:
    by_prefix[s["text"][:10]] = s

def sid(prefix):
    hits = [s for s in out2 if s["text"].startswith(prefix)]
    if not hits:
        raise SystemExit(f"找不到锚点: {prefix}")
    return hits[0]["id"]

def item(iid, comp, mode, start, end, beats, props):
    return {
        "id": iid,
        "mode": mode,
        "composition": comp,
        "start_seg": sid(start),
        "end_seg": sid(end),
        "beats": [sid(x) for x in beats],
        "props": props,
    }

items = []

items.append(item(
    "c01_source_doc", "SourceDocCard", "arch_pip",
    "结果11月25号", "甚至闹出金融风险",
    ["结果11月25号", "白纸黑字的点名", "搞不好会给地方国资", "甚至闹出金融风险"],
    {
        "eyebrow": "SOURCE DOCUMENT · 央媒定调",
        "masthead": "学习时报",
        "dateText": "2025.11.25",
        "headline": "央媒点名：这轮算力不能这么建",
        "lines": [
            {"text": "算力供给要避免「一哄而上」", "accent": "cyan", "note": "定调"},
            {"text": "地方平台企业盲目采购", "accent": "cyan", "note": "点名"},
            {"text": "中低端算力芯片", "accent": "cyan", "note": "标的"},
            {"text": "留下一堆债务，甚至闹出金融风险", "accent": "alert", "note": "风险"},
        ],
        "source": "中央党校《学习时报》· 2025 年 11 月 25 日",
    },
))

left = {
    "tag": "头部互联网大厂",
    "nodes": [
        {"title": "最先进的卡", "sub": "新一代旗舰算力"},
        {"title": "大模型 + 真实客户", "sub": "手里捏着需求"},
        {"title": "正向现金流", "sub": "开机即满负荷"},
    ],
}
right = {
    "tag": "地方平台公司",
    "nodes": [
        {"title": "圈地 · 盖机房", "sub": "先把门票抢到手"},
        {"title": "中低端芯片", "sub": "客户还没找到"},
        {"title": "迭代淘汰", "sub": "改造贵得离谱"},
    ],
}

items.append(item(
    "c02_capital_left", "CapitalCompare", "arch_pip",
    "大家抢的压根就不是同一种东西", "还能挣回真金白银",
    ["大家抢的压根就不是同一种东西", "抢的是最先进的卡", "机器一开机就能满负荷"],
    {
        "eyebrow": "SAME WORD · DIFFERENT GAME",
        "headline": "同样是抢算力，抢的压根不是同一种东西",
        "phase": "left",
        "left": left,
        "right": right,
    },
))

items.append(item(
    "c03_capital_both", "CapitalCompare", "arch_pip",
    "但是不少小的地方平台", "谁敢接这个盘",
    ["但是不少小的地方平台", "他们是先抢了门票", "就急吼吼的买了一堆中低端", "企业拿来用,改造成本"],
    {
        "eyebrow": "SAME WORD · DIFFERENT GAME",
        "headline": "同样是抢算力，抢的压根不是同一种东西",
        "phase": "both",
        "left": left,
        "right": right,
    },
))

items.append(item(
    "c04_latency_wall", "LatencyWall", "arch_pip",
    "金融交易,智能制造", "机房修得再气派",
    ["金融交易,智能制造", "这些真金白银的业务", "本地没有那么多数字化需求", "机房修得再气派"],
    {
        "eyebrow": "PHYSICS DOES NOT NEGOTIATE",
        "headline": "业务要贴着用户跑，机房却建在几百公里外",
        "items": [
            {"label": "金融交易", "icon": "trade"},
            {"label": "智能制造", "icon": "factory"},
            {"label": "车联网", "icon": "car"},
            {"label": "医疗诊断", "icon": "medical"},
        ],
        "wallLabel": "物理距离",
        "wallSub": "时延墙",
        "idleLabel": "只能吃灰",
    },
))

items.append(item(
    "c05_depreciation", "DepreciationFull", "full",
    "以前盖产房,修园区", "融资利息秒秒钟",
    ["以前盖产房,修园区", "可制算中心是什么呢", "硬件折旧极其残暴", "上,电费运为融资利息", "融资利息秒秒钟"],
    {
        "eyebrow": "DEPRECIATION · 折旧速度",
        "title": "同样一笔钱，命完全不一样",
        "greenLabel": "传统基建",
        "greenNote": "20–30 年折旧 · 能抵押 · 能扛周期",
        "redLabel": "智算中心",
        "redNote": "3–5 年迭代归零 · 残值趋近于零",
        "counterTitle": "电闸一合上，账单开始跳",
        "tags": ["电费", "运维", "融资利息"],
    },
))

items.append(item(
    "c06_sunk_cost", "BleedCard", "arch_pip",
    "直接就把地方国资的现金流拖垮了", "折算的昆金兽",
    ["直接就把地方国资的现金流拖垮了", "空置的厂房顶多算是呆账", "折算的昆金兽"],
    {
        "eyebrow": "SUNK COST · 沉没成本",
        "headline": "都是空着，一个还能抵押，一个每秒都在烧钱",
        "leftTitle": "空置的厂房",
        "leftWord": "呆账",
        "leftNote": "钢筋水泥还立着 · 能抵押 · 能扛周期",
        "rightTitle": "空转的智算中心",
        "rightWord": "吞金兽",
        "rightNote": "按秒扣费 · 停不下来 · 越等越亏",
        "stamp": "按秒烧钱",
    },
))

items.append(item(
    "c07_policy_tighten", "PolicyShift", "arch_pip",
    "以后谁还想在国家枢纽节点之外", "审批口子肯定会越收越紧",
    ["以后谁还想在国家枢纽节点之外", "算力项目讲故事", "审批口子肯定会越收越紧"],
    {
        "state": "tighten",
        "eyebrow": "POLICY SHIFT · 政策风向",
        "headline": "往后，低效算力项目基本没戏",
        "stampText": "审批收紧",
    },
))

items.append(item(
    "c08_policy_switch", "PolicyShift", "arch_pip",
    "别再自己举着买硬件", "政府只为真正用得上的算力买单",
    ["别再自己举着买硬件", "买算力服务,租算力", "政府只为真正用得上"],
    {
        "state": "switch",
        "eyebrow": "POLICY SHIFT · 政策风向",
        "headline": "别再举债买硬件，改成买算力",
        "toggleLeft": "举债买卡",
        "toggleRight": "买服务",
        "services": ["算力服务", "算力银行", "算力超市"],
    },
))

items.append(item(
    "c09_policy_network", "PolicyShift", "arch_pip",
    "所以以后你别再听谁吹", "近全国的一体化算力网",
    ["所以以后你别再听谁吹", "算力的下半场拼的就是", "近全国的一体化算力网"],
    {
        "state": "network",
        "eyebrow": "POLICY SHIFT · 政策风向",
        "headline": "下半场拼的是算电协同和一张网",
        "networkSub": "算电协同 · 跨区域调度 · 把闲置算力卖出去",
    },
))

items.append(item(
    "c10_quote_full", "QuoteFull", "full",
    "见起来就是政绩", "会帮所有人算清楚",
    ["见起来就是政绩", "算力时代,用起来才是资产", "用不起来那就是按秒计费"],
    {
        "eyebrow": "TAKEAWAY · 一句话",
        "lines": [
            {"prefix": "基建时代，建起来就是", "emphasis": "政绩", "color": "muted"},
            {"prefix": "算力时代，用起来才是", "emphasis": "资产", "color": "emerald"},
            {"prefix": "用不起来，就是按秒计费的", "emphasis": "负债", "color": "alert"},
        ],
        "watermark": "算力下半场 · 2025",
    },
))

board = {"fps": 30, "concurrency": 4, "items": items}
Path("work/storyboard.json").write_text(
    json.dumps(board, ensure_ascii=False, indent=2), encoding="utf-8"
)

print("segments:", len(out2))
for it in items:
    print(it["id"], it["start_seg"], "->", it["end_seg"], it["beats"])
