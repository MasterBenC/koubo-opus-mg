# 模板 props 速查表

写 `work/storyboard.json` 时只填 `props` 里的字段，`mode` 与 `durationInFrames` 由
`scripts/02_preflight_render.mjs` 自动注入（手填会被覆盖）。

通用约定：
- `accent` 只取 `"cyan" | "emerald" | "alert"`（默认见各模板）；
- 文案红线：主标题 ≤12 字、每条要点 ≤18 字、单卡要点 ≤4 条、节点标题 ≤8 字；
- 严禁 Emoji、严禁白底、严禁亮黄/土金渐变；
- 组件内部的入场/退场动画全部由 `useCurrentFrame()` 驱动，写 storyboard 时**不要**考虑时间曲线。

---

## 1. MetricImpact（`top_card` 首选）

核心数字冲击：大数字滚动定格 + 涨跌胶囊 + 进度条 + 底部 1–3 个小指标。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `title` | string | ✔ | 指标标题，≤12 字 |
| `value` | number | ✔ | 目标数值，会从 0 滚动到它 |
| `decimals` | number | | 小数位，默认 0 |
| `prefix` / `suffix` | string | | 数字前后缀，如 `suffix: "min"` |
| `eyebrow` | string | | 顶部小字（英文大写更稳），默认 `KEY METRIC` |
| `deltaLabel` | string | | 右上角胶囊，如 `原耗时 70+ min` |
| `progressPct` | number | | 底部进度条百分比，默认 78 |
| `accent` | string | | 默认 `emerald` |
| `subMetrics` | `{label,value}[]` | | 最多 3 个，超出被裁 |

```json
{
  "id": "clip_01",
  "mode": "top_card",
  "composition": "MetricImpact",
  "start_seg": "S03",
  "end_seg": "S05",
  "props": {
    "eyebrow": "EFFICIENCY JUMP",
    "title": "剪辑耗时压缩",
    "value": 5,
    "suffix": "min",
    "deltaLabel": "原耗时 70+ min",
    "progressPct": 92,
    "accent": "emerald",
    "subMetrics": [
      { "label": "渲染范围", "value": "仅局部动效" },
      { "label": "音频重编", "value": "0 损耗直通" },
      { "label": "安全区", "value": "避让底部 1/4" }
    ]
  }
}
```

---

## 2. ArchFlow（`arch_pip` 首选）

声明式网格架构图：`col`/`row` 描述拓扑，引擎自动算贝塞尔连线，不会穿模。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `headline` | string | ✔ | 大标题，≤12 字 |
| `cols` | number | ✔ | 网格列数，建议 2–3 |
| `rows` | number | ✔ | 网格行数，建议 2–3（≥4 时间隙自动收紧） |
| `nodes` | ArchNode[] | ✔ | 节点 |
| `edges` | ArchEdge[] | ✔ | 连线 |
| `eyebrow` | string | | 默认 `SYSTEM ARCHITECTURE` |
| `stepIntervalFrames` | number | | 分步间隔帧数，默认按总时长自动均分 |

`ArchNode`：`id`(string, 必填) / `col` / `row` / `colSpan?` / `badge?` / `title`(≤8 字) /
`sub?`(≤18 字) / `accent?` / `step`(number, 必填，0 起)。

`ArchEdge`：`from` / `to`(节点 id) / `label?` / `step`(必填) / `accent?`。
同一 `step` 的节点与连线同时点亮；`step` 最大值决定分几步演完。

```json
{
  "id": "clip_02",
  "mode": "arch_pip",
  "composition": "ArchFlow",
  "start_seg": "S12",
  "end_seg": "S17",
  "props": {
    "eyebrow": "CROSS-BORDER PENETRATION",
    "headline": "看似三层隔离，其实一眼穿透",
    "cols": 2,
    "rows": 3,
    "nodes": [
      { "id": "n1", "col": 0, "row": 0, "colSpan": 2, "badge": "实控人", "title": "境内自然人股东", "sub": "税务居民身份未隔离", "accent": "cyan", "step": 0 },
      { "id": "n2", "col": 0, "row": 1, "badge": "第一层", "title": "BVI 壳公司", "sub": "无实质经营场所", "accent": "cyan", "step": 1 },
      { "id": "n3", "col": 1, "row": 1, "badge": "第二层", "title": "香港持股公司", "sub": "仅持有银行账户", "accent": "cyan", "step": 1 },
      { "id": "n4", "col": 0, "row": 2, "colSpan": 2, "badge": "穿透结果", "title": "CRS 消极非金融机构", "sub": "余额收益交换回境内", "accent": "alert", "step": 2 }
    ],
    "edges": [
      { "from": "n1", "to": "n2", "label": "100% 持股", "step": 1, "accent": "cyan" },
      { "from": "n2", "to": "n3", "label": "全资控股", "step": 1, "accent": "cyan" },
      { "from": "n3", "to": "n4", "label": "实质穿透", "step": 2, "accent": "alert" }
    ]
  }
}
```

---

## 3. SplitCompare（`top_card`）

左右双列暗色对比板，右列默认高亮。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `headline` | string | ✔ | ≤12 字 |
| `left` | CompareColumn | ✔ | `{tag,title,accent,points[]}`，points ≤4 条 |
| `right` | CompareColumn | ✔ | 同上 |
| `eyebrow` | string | | 默认 `STRUCTURAL COMPARISON` |

```json
{
  "id": "clip_03",
  "mode": "top_card",
  "composition": "SplitCompare",
  "start_seg": "S24",
  "end_seg": "S28",
  "props": {
    "headline": "为什么以前剪得慢还发糊",
    "left":  { "tag": "旧流程", "title": "Python 逐帧硬渲", "accent": "alert",   "points": ["内存爆表", "二次重压", "盲避字幕区"] },
    "right": { "tag": "新流水线", "title": "透明贴片",       "accent": "emerald", "points": ["只渲局部", "CRF 14", "坐标死锁"] }
  }
}
```

---

## 4. StepLadder（`top_card`）

纵向 3–4 步阶梯，左侧进度轴随口播依次点亮，历史步自动柔化。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `headline` | string | ✔ | ≤12 字 |
| `steps` | StepItem[] | ✔ | 1–4 条，超出被裁 |
| `eyebrow` | string | | 默认 `EXECUTION PLAYBOOK` |
| `accent` | string | | 默认 `emerald` |

`StepItem`：`title`(✔, ≤12 字) / `desc?`(≤18 字) / `code?`(圈内编号，默认 `01`、`02`…)。

```json
{
  "id": "clip_04",
  "mode": "top_card",
  "composition": "StepLadder",
  "start_seg": "S31",
  "end_seg": "S34",
  "props": {
    "headline": "三步锁死成片质量",
    "accent": "cyan",
    "steps": [
      { "title": "短句对轨", "desc": "先切句再排镜头", "code": "01" },
      { "title": "先审后渲", "desc": "拼图确认再渲染", "code": "02" },
      { "title": "准无损贴片", "desc": "音频全程直通", "code": "03" }
    ]
  }
}
```

---

## 5. CodeSpotlight（`arch_pip`）

暗色代码/终端窗：行号 + 聚光灯带，非焦点行自动压暗，底部可挂批注。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `filename` | string | ✔ | 窗口标题，如 `pipeline.sh` |
| `lines` | string[] | ✔ | 最多 16 行，超出被裁 |
| `highlightLines` | number[] | | 1 起的行号；**留空则全部视为焦点**（不压暗） |
| `headline` | string | | 卡片大标题 |
| `callout` | string | | 底部批注，≤18 字 |

```json
{
  "id": "clip_05",
  "mode": "arch_pip",
  "composition": "CodeSpotlight",
  "start_seg": "S40",
  "end_seg": "S44",
  "props": {
    "filename": "pipeline.sh",
    "headline": "一条命令完成合片",
    "lines": [
      "python scripts/01_local_asr.py rough.mp4",
      "node   scripts/02_preflight_render.mjs --preview",
      "node   scripts/02_preflight_render.mjs --render",
      "python scripts/03_ffmpeg_compose.py rough.mp4 out.mp4"
    ],
    "highlightLines": [2, 4],
    "callout": "全流程本地，零上传"
  }
}
```

---

## 6. NewsSpotlight（`top_card` / `arch_pip`）· 新闻截图特写

新闻截图实物 + CameraRig 缓慢推进 + HighlighterMark 划重点。截图放 `work/media/`，
`src` 写本地路径时 preflight 会自动复制到 `public/media/` 并改用 `staticFile`。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `src` | string | ✔ | `work/media/...`、`public/` 相对路径、data URI 或 http URL |
| `sourceName` | string | | 来源角标 |
| `publishDate` | string | | 日期角标，建议 `YYYY-MM-DD` |
| `headline` | string | | 底部标题 |
| `highlights` | NewsHighlight[] | | 0–1 归一化框选；字段 `x/y/w/h/label/accent/mode/startFrame` |
| `cameraZoom` | number | | 推进终点缩放，默认 1.18 |
| `focusX` / `focusY` | number | | 镜头焦点，默认取第一个 highlight 的中心 |

```json
{
  "id": "clip_04",
  "mode": "top_card",
  "composition": "NewsSpotlight",
  "start_seg": "S31",
  "end_seg": "S35",
  "props": {
    "src": "work/media/news_001.png",
    "sourceName": "学习时报",
    "publishDate": "2025-11-25",
    "headline": "央媒点名：这轮算力不能这么建",
    "highlights": [
      { "x": 0.12, "y": 0.24, "w": 0.6, "h": 0.16, "label": "一哄而上", "accent": "alert" }
    ]
  }
}
```

---

## 7. BrollHud（`top_card` / `arch_pip`）· B-roll 透明前景

纯透明 HUD，不铺底色。B-roll 由 `03_ffmpeg_compose.py` 在 FFmpeg 层先合成，
本组件只负责微光圆角框、左上角「资料画面 / 来源 · 日期」角标和可选关键词条。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `badgeLabel` | string | | 左上角角标，默认「资料画面」 |
| `sourceName` | string | | 来源名称 |
| `publishDate` | string | | 日期 |
| `keywords` | string[] | | 底部关键词条，最多 4 个 |

分镜项还要声明 `broll_video`、`broll_fit`、`broll_fade`，见 `README.md`。

---

## 10% 定制组件

确认 7 个模板都套不上时，才写定制组件：

1. 复制 `references/gold_standard_custom.tsx` 到 `src/custom/YourName.tsx`；
2. 把 import 前缀 `../src/` 改成 `../`（`../primitives/SafeStage`、`../tokens`）；
3. 必须包 `<SafeStage mode={mode}>` + `<GlassPanel>`，只用 `TOKENS` 里的颜色与字体；
4. 在 `src/Root.tsx` 里加一个 `<Composition id="YourName" ... calculateMetadata={dynamicMeta} />`；
5. 重跑 `--preview`：`02` 会扫描 `src/` 里所有 `<Composition id="...">` 并拦住未注册的 id。
