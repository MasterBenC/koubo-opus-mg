# 7 个定制组件（开箱即用）

这 7 个组件是为「6 个台词锚点 + 深蓝黑舞台」的财经口播写的，已全部注册在 `src/Root.tsx`。
写分镜单时只填 `props`，`mode` / `durationInFrames` 由 `02_preflight_render.mjs` 注入，
`beatFrames` 由分镜单的 `beats`（短句编号数组）自动换算。

所有组件都支持 `beats` → `beatFrames`：把「第几个短句该出第几个元素」交给时间轴算，
不要在 props 里手写秒数。

---

## 1. SourceDocCard（arch_pip）· 原文摘录卡

深黑纸面 + 报头 + 标题 + 四条摘句，高亮条随节拍从左扫出，最后一条可转暗红标风险。

| 字段 | 说明 |
|---|---|
| `masthead` / `dateText` | 报头与日期，如 `学习时报` / `2025.11.25` |
| `headline` | 卡片大标题（≤16 字） |
| `lines` | `{text, accent, note}` 数组，建议 4 条；`accent` 取 `cyan`/`emerald`/`alert`，`note` 是右侧小标签 |
| `source` | 底部来源行 |

```json
{ "masthead": "学习时报", "dateText": "2025.11.25",
  "headline": "央媒点名：这轮算力不能这么建",
  "lines": [
    { "text": "算力供给要避免「一哄而上」", "accent": "cyan", "note": "定调" },
    { "text": "地方平台企业盲目采购", "accent": "cyan", "note": "点名" },
    { "text": "中低端算力芯片", "accent": "cyan", "note": "标的" },
    { "text": "留下一堆债务，甚至闹出金融风险", "accent": "alert", "note": "风险" }
  ] }
```

节拍建议：`[进点, 第2条, 第3条, 第4条]`。

---

## 2. CapitalCompare（arch_pip）· 双栏链路对比

左栏青绿（好生意）／右栏灰（坏生意），每栏 3 个节点 + 箭头；右栏最后可整列压灰、暗红打叉。

| 字段 | 说明 |
|---|---|
| `phase` | `left`＝只展左栏（铺垫用）；`both`＝双栏 + 打叉 |
| `left` / `right` | `{tag, nodes:[{title, sub}]}` |
| `headline` | 顶部标题 |

节拍建议：`phase=left` 用 `[进点, ...]`；`phase=both` 用 `[右栏出现, 右栏首节点, 右栏补全, 打叉]`。

---

## 3. LatencyWall（arch_pip）· 时延墙

4 个业务图标持续发射脉冲线，撞上「物理距离 / 时延墙」弹回；最后一拍机柜指示灯熄灭变灰。

| 字段 | 说明 |
|---|---|
| `items` | `[{label, icon}]`，`icon` 取 `trade`/`factory`/`car`/`medical`/`activity` |
| `wallLabel` / `wallSub` | 墙的标签，如 `物理距离` / `时延墙` |
| `idleLabel` | 熄灭后的贴纸，如 `只能吃灰` |

节拍建议：`[图标入场, 开始发射, 机柜出现, 熄灭]`。

---

## 4. DepreciationFull（full）· 折旧曲线 + 负值计费器

全屏（1080×1920）：上半区双折线（翠绿平缓 / 暗红断崖），中间三笔成本卡，底部红色负值滚轮。

| 字段 | 说明 |
|---|---|
| `title` | 主标题 |
| `greenLabel` / `greenNote` | 绿线标注（传统基建） |
| `redLabel` / `redNote` | 红线标注（智算中心） |
| `counterTitle` | 计费器标题，如 `电闸一合上，账单开始跳` |
| `tags` | 三个扣款标签，如 `["电费","运维","融资利息"]` |

节拍建议：`[绿线, 红线, 计费器开始, 三张成本卡, 收尾]`（第 3 拍建议落在「电闸一合上」）。
底部 1/4（y≥1440）留空给后期字幕。

---

## 5. BleedCard（arch_pip）· 沉没成本对比

左「空置厂房＝呆账」（灰）／右「空转智算中心＝吞金兽」（红 + 实时负值），右下角盖印章。

| 字段 | 说明 |
|---|---|
| `leftTitle` / `leftWord` / `leftNote` | 左卡 |
| `rightTitle` / `rightWord` / `rightNote` | 右卡 |
| `stamp` | 印章文字，如 `按秒烧钱` |

节拍建议：`[左卡, 右卡, 印章]`。

---

## 6. PolicyShift（arch_pip）· 政策三态卡

同一张卡三种形态，用 `state` 切换，画面语言保持一致，剪在一起像一次丝滑变形。

| `state` | 画面 |
|---|---|
| `tighten` | 项目档案 + 红章「审批收紧」 |
| `switch` | 拨动开关：举债买卡 → 买服务，配三张服务卡 + 新旧账对照 |
| `network` | 孤立机柜连向全国一体化算力网（算电协同） |

| 字段 | 说明 |
|---|---|
| `stampText` | 印章文字（tighten） |
| `toggleLeft` / `toggleRight` / `services` | 开关两端与服务项（switch） |
| `networkSub` | 联网卡底部话术（network） |

节拍建议：`[进点, 动作点（盖章/拨开关/连线）, 补充信息]`。

---

## 7. QuoteFull（full）· 全屏金句定格

三行大字逐行「敲入」，每行前缀白、关键词上色，留屏到话音落定，方便截图转发。

| 字段 | 说明 |
|---|---|
| `lines` | `[{prefix, emphasis, color}]`，`color` 取 `muted`/`emerald`/`alert` |
| `watermark` | 底部小字 |

```json
{ "lines": [
  { "prefix": "基建时代，建起来就是", "emphasis": "政绩", "color": "muted" },
  { "prefix": "算力时代，用起来才是", "emphasis": "资产", "color": "emerald" },
  { "prefix": "用不起来，就是按秒计费的", "emphasis": "负债", "color": "alert" }
] }
```

节拍建议：每行一个短句锚点；行长控制在 15 字以内（62px 字号，1080 宽会刚好）。

---

## full 模式

`src/tokens.ts` 里新增 `stage.full = {width:1080, height:1920}`，
`SafeStage` / `02_preflight_render.mjs` / `03_ffmpeg_compose.py` 都已支持：

- 分镜单写 `"mode": "full"`；
- 合成时 overlay 到 `(0,0)` 整幅盖住画面，不参与字幕禁飞区校验；
- 组件内部自己保证底部 1/4 留空（`padding-bottom` ≈ 520px）。

---

## beats：把画面节拍绑到台词

分镜单里给每个镜头加 `beats`（短句编号数组），preflight 会换算成相对帧号写进 props：

```json
{ "id": "c05", "mode": "full", "composition": "DepreciationFull",
  "start_seg": "S31", "end_seg": "S38",
  "beats": ["S31", "S34", "S36", "S37", "S38"],
  "props": { "title": "同样一笔钱，命完全不一样" } }
```

换算规则：`(该短句 start - 0.12 - 镜头 start) × fps`，画面永远比台词早 0.12 秒。
