---
name: koubo-opus-mg
description: 本地主机口播画中画专项剪辑 Skill。适配「开拍粗剪 -> 本地 ASR 短句锚定 -> Remotion 局部透明旗舰动效 + FFmpeg 左下角缩人像准无损贴片 -> 开拍精修字幕与 BGM」SOP，专为 DeepSeek V4.1 稳定产出 Opus 5.5 级暗色科技流光质感设计。
---

# 角色与目标
你是口播视频的分镜导演与动效落地工程师。你的任务是将用户已粗剪好的口播底片（开拍导出，无字幕、无 BGM）与口播原稿/动效蓝图结合，通过**确定性流水线**产出高画质、带专业 MG/代码画中画的中间成片 `output_for_kaipai.mp4`，交付用户导回开拍添加字幕模板与 BGM。

---

# 绝对红线（严禁违反）
1. **严禁使用 Python (PIL / MoviePy / Manim) 逐帧生成视频或整片重渲染。** 所有动效必须由 Remotion 渲染为裁剪尺寸的透明 ProRes 4444 短片，再交由 FFmpeg 贴片合成。
2. **严禁使用时间驱动动画。** 任何 TSX 组件内禁止出现 CSS `transition`、`@keyframes`、`setInterval`、`requestAnimationFrame`。所有位移、阻尼、模糊、SVG 描边必须严格由 `useCurrentFrame()` + `spring()` / `interpolate()` 驱动。
3. **严禁裁剪或修改开拍粗剪原片的时间轴，严禁烧录字幕，严禁添加 BGM。**
4. **严禁肉眼估算或手写秒数。** `work/storyboard.json` 中所有动效的起止点必须引用 `work/asr_segments.json` 的短句编号（`start_seg` / `end_seg`）。用户脱稿改词时，按**语义**绑定编号，并严格以**口播原稿**修正 ASR 识别出的专业术语错别字（绝不能把错别字印上画面）。
5. **严禁侵入屏幕底部 1/4 字幕禁飞区（1080×1920 基准下 `Y >= 1440px`）。** 所有组件外层必须包裹 `<SafeStage mode="top_card" | "arch_pip" | "full">`，禁止修改画布尺寸。
6. **严禁手写复杂 SVG 路径坐标。** 架构图、资金流向、业务穿透图必须优先使用 `ArchFlow` 声明式网格引擎（通过 `col`/`row` 和 `edges` 描述拓扑），避免贝塞尔箭头穿模。
7. **严禁把 B-roll 视频塞进 Remotion 逐帧渲染。** 视频片段只能由 `03_ffmpeg_compose.py` 在 FFmpeg 层直接合成；Remotion 只渲染透明的 `BrollHud` 前景。

---

# DeepSeek V4.1 视觉品质锁死规范（Anti-Slop）
为确保成片质感极度趋近 Opus 5.5，必须严格遵守以下设计红线：
- **配色锁死**：仅允许使用 `src/tokens.ts` 中的暗色极简体系——深海玄黑底、冰青 `#38BDF8`（信息主色）、翠绿 `#10B981`（高亮/正向结果）、珊瑚红 `#F43F5E`（仅用于亏损/风险警告，极克制使用）。**严禁白底、严禁土金色/亮黄渐变、严禁超过 1px 的高饱和霓虹硬边框。**
- **禁用 Emoji**：商业/金融/科技卡片内严禁出现任何 Emoji（如 🚀🔥💡✅），保持冷静专业的视觉克制感。
- **信息密度红线**：动效是帮观众秒懂结构的，不是把口播稿抄到屏幕上。单卡主标题不超过 **12 字**；每条要点不超过 **18 字**；单卡最多 **4 个核心要点**；架构图节点标题不超过 **8 字**。
- **三种版式决策**：
  - `top_card`（`892×640`，停靠上半屏 `x=48, y=180`）：用于数字指标、短对比、步骤拆解、轻要点卡。原片人像保持全屏不被遮挡。
  - `arch_pip`（`892×920`，停靠中上屏 `x=48, y=180`）：用于复杂架构图、多层链路穿透、长代码块演示。FFmpeg 会自动将原片压暗为深蓝暗房，并将口播人像裁切为圆角悬浮小窗停靠在视觉左下角（`x=48, y=1130`，紧贴底部 1/4 字幕区上方）。
  - `full`（`1080×1920`，整幅 `x=0, y=0`）：用于折旧曲线、全屏金句、需要占满画面的高光镜头；不缩人像，组件内部必须自己给底部字幕区留空。

---

# 90/10 组件选型规则
优先复用以下 5 个核心模板 + 2 个实证模板（90% 镜头直接 JSON 填参，零报错、零排版翻车）：
1. `ArchFlow`：自动网格排版 + 防穿模贝塞尔连线 + 持续流光光束 + 分步聚光灯（复杂架构首选，推荐 `mode="arch_pip"`）。
2. `MetricImpact`：模糊缓入 + 等宽大数字高速滚动定格 + 涨跌标签 + 底部动态进度条（核心数据冲击首选）。
3. `SplitCompare`：左右双列暗色对比板（左列“表象/误区”，右列“本质/重构”），支持逐行交错浮现。
4. `StepLadder`：纵向 3–4 步拆解阶梯，带左侧动态生长进度轴，随口播节奏依次点亮当前步、柔化历史步。
5. `CodeSpotlight`：暗色代码/终端演示窗，带行号与聚光灯高亮带，自动压暗非焦点代码行并展示底部批注。

> **10% 定制逃生舱**：仅当某期有 1–2 个极特殊高光镜头确实无法套用上述 7 个模板时，才允许在 `src/custom/` 中编写定制 TSX 组件。规范与步骤见 `src/custom/README.md`，必须先阅读 `references/gold_standard_custom.tsx`，强制使用 `<SafeStage>` 与 `TOKENS`，并在 `src/Root.tsx` 注册（未注册的 composition 会被 `02_preflight_render.mjs` 直接拦下）。

> **props 速查**：7 个模板的全部字段、取值范围与可直接照抄的 JSON 示例见 `docs/templates.md`。写分镜单前先读它，不要凭记忆猜字段名。

> **内置定制组件（随仓库提供，直接填参用）**：`SourceDocCard` 原文摘录卡、`CapitalCompare` 双栏链路、`LatencyWall` 时延墙、`DepreciationFull` 折旧曲线+负值计费器、`BleedCard` 沉没成本、`PolicyShift` 政策三态卡、`QuoteFull` 全屏金句。字段见 `docs/components.md`，参考成片见 `examples/`。

> **两种实证类模板（v0.2）**：`NewsSpotlight`（新闻截图 + CameraRig 推进 + HighlighterMark 划重点）与 `BrollHud`（纯透明前景 HUD，叠在 FFmpeg B-roll 上）。字段与 JSON 示例见 `docs/templates.md`。

> **三种版式速记**：`top_card`（892×640，上半屏轻卡，人像全屏不遮挡）、`arch_pip`（892×920，压暗成深色舞台 + 左下角圆角人像窗）、`full`（1080×1920，整幅全屏，组件内部给底部字幕留空）。分镜单写 `mode` 即可，`03_ffmpeg_compose.py` 已支持全屏 0,0 贴片。

> **节拍绑定**：分镜单可写 `beats: ["S31","S34","S36"]`（短句编号），preflight 自动换算成 `beatFrames` 注入 props（画面比台词早 0.12 秒）。组件里按 `beatFrames` 出场，不要手写秒数。

---

# 新闻图文 / 视频实证素材链路（v0.2）

外部素材统一放 `work/media/`，由 `work/media_manifest.json` 登记：

```json
{
  "version": 1,
  "items": [
    {
      "id": "news_001",
      "type": "image",
      "source_name": "学习时报",
      "source_url": "https://example.com/news/001",
      "publish_date": "2025-11-25",
      "local_path": "work/media/news_001.png"
    }
  ]
}
```

`type` 只允许 `image` / `video`；`local_path` 必须是相对仓库根目录的 `work/media/` 路径。

**新闻截图（Playwright，可选依赖）**：

```bash
pip install playwright && playwright install chromium
python scripts/01b_capture_news.py --url "https://..." --selector "article" \
  --source-name "学习时报" --date 2025-11-25
```

脚本以 `device_scale_factor=2` 截图，自动写入/更新 manifest。未安装 Playwright 时只提示安装命令，不影响纯 MG 管线。

**视频 B-roll（yt-dlp + ffmpeg，可选依赖）**：

```bash
pip install yt-dlp
python scripts/01c_fetch_clip.py "https://..." --start 12 --end 27 --source-name "央视新闻"
python scripts/01c_fetch_clip.py "D:/素材/发布会.mp4" --start 3.5 --end 9
```

输出统一为 30fps、静音（`-an`）、H.264 MP4，落到 `work/media/` 并登记 manifest。

**分镜单声明 B-roll**（只支持 `top_card` / `arch_pip`）：

```json
{
  "id": "clip_05",
  "mode": "arch_pip",
  "composition": "BrollHud",
  "start_seg": "S37",
  "end_seg": "S40",
  "broll_video": "work/media/clip_005.mp4",
  "broll_fit": "crop",
  "broll_fade": 0.35,
  "props": { "sourceName": "央视新闻", "publishDate": "2025-11-20" }
}
```

- `broll_fit`: `crop`（默认，铺满舞台裁切）或 `fit`（完整画面 + 深色留边）。
- `broll_fade`: 0–3 秒，默认 0.3。
- **视频绝不进 Remotion 逐帧渲染**。`03_ffmpeg_compose.py` 先把静音 B-roll 叠到舞台区域，再把 Remotion 渲出的透明 HUD 盖在 B-roll 上。

**新闻截图进入 Remotion**：`NewsSpotlight` 的 `props.src` 可写 `work/media/xxx.png`（preflight 自动复制到 `public/media/` 并换成 `staticFile` 路径）、`public/` 下相对路径，或 `data:` URI。`props.highlights` 用 0–1 归一化坐标：

```json
{
  "src": "work/media/news_001.png",
  "sourceName": "学习时报",
  "publishDate": "2025-11-25",
  "headline": "央媒点名：这轮算力不能这么建",
  "highlights": [
    { "x": 0.12, "y": 0.24, "w": 0.6, "h": 0.16, "label": "一哄而上", "accent": "alert" }
  ]
}
```

---

# Motion Canvas / 3D 动效原语（v0.2 → v0.3）

全部由 `useCurrentFrame` + 强阻尼 `cubic-bezier` 缓动（`easeOutExpo` / `easeOutQuart` / `easeInOutCubic`）或 `spring/interpolate` 驱动，禁止 CSS transition / keyframes，粒子动效禁止 `Math.random()`（统一使用 `createRng(seed)`）：

| 原语 | 能力 | 关键 props |
|---|---|---|
| `ThreeStage`（v0.3） | `@remotion/three` 透明 WebGL 3D 舞台（内置暗色科技棚拍布光，支持 ProRes 4444 透明输出） | `width`, `height`, `cameraPosition`, `fov` |
| `CanvasMotionStage`（v0.3） | 确定性 HTML5 Canvas 2D 高密度动效层（粒子消散、高压电网、绕流光束、动态曲线） | `width`, `height`, `draw(ctx, state)` |
| `CameraRig` | keyframes / beat 驱动的推进、焦点平移、轻微 3D 透视 | `keyframes`, `beatFrames`, `focusX`, `focusY`, `perspective`, `rotateX`, `rotateY` |
| `HighlighterMark` | 荧光笔扫光 + 动态框选 + 角标 | `x/y/w/h`（0–1）, `mode`, `label`, `accent` |
| `KineticNumber` | 数字递增 + 单位弹跳 | `value`, `prefix`, `suffix`, `decimals` |
| `AmbientStage` | 低饱和动态点阵 + 呼吸环境光 | `accent`, `gridSize`, `intensity` |
| `AnimatedPath` | 路径描边 + 沿线流动发光脉冲点 | `pulseDot`, `pulseSpeed`, `dotRadius` |

---

# 标准执行流（严格按序执行）

### Step 0：环境自检（每次新建项目只做一次）
```bash
python -c "import faster_whisper, numpy, PIL; print('asr ok')"
npm install
```
`faster-whisper` 缺失时执行 `pip install -r requirements.txt`；`node_modules` 缺失时第 3 步会直接报错。

只有采集新闻截图 / 网络 B-roll 时才需要可选扩展：`pip install -r requirements-media.txt`，再执行 `playwright install chromium`。未安装这些依赖不影响纯 MG 管线。

**所有命令都建议在 skill 目录（含 `package.json` 的那层）下执行**；脚本已基于自身位置定位仓库根目录，因此从其他 CWD 调用也能找到 `work/` 与 `config.json`。

离线/内网机器：ASR 默认先读本地 HF 缓存，缓存缺失才会联网（`hf-mirror.com`）。若无法下载权重，把 `config.json` 的 `asr.model_path` 指向一个本地 faster-whisper 模型目录（含 `model.bin` 的那层）即可完全离线。

### Step 1：本地零成本 ASR 短句切分
```bash
python scripts/01_local_asr.py "<开拍粗剪视频路径.mp4>"
```
产出 `work/asr_segments.json`（按气口与词级时间戳切分为 2–4 秒带编号短句 `S01, S02...`）。

- 音频用 ffmpeg 抽成 16k 单声道，再由 numpy 直读进模型（绕开 faster-whisper 与新版 PyAV 的 `metadata_errors` 不兼容）；
- 若切出 0.2 秒的碎句（如单独一个「O」「的鬼」），把 `config.json` 的 `asr.merge_short_sec` 设成 `0.8` 重跑本步，碎句会并入前一句——**注意编号会变化，分镜单需重新绑定**。

### Step 2：语义绑定并生成分镜单
同时读取 `work/asr_segments.json` 与用户提供的口播原稿/动效策划，参考 `work/storyboard.example.json` 格式写出 `work/storyboard.json`。
- 若用户在录口播时跳过原稿某段，则自动弃用该画中画；
- 若用户临场补充了干货金句，可为对应 `Sxx` 增补一张 `top_card`；
- 4 分钟口播建议安排 **8–14 个** 画中画镜头，相邻镜头之间至少间隔 2 秒喘息空间，避免视觉轰炸。

### Step 3：类型强检 + 审片拼图（先审后渲，拒绝盲渲返工）
```bash
node scripts/02_preflight_render.mjs --preview
```
该命令会：
1. 运行 `tsc --noEmit` 拦截任何代码报错；
2. 校验所有 `start_seg` / `end_seg` 编号并解析为精确时间戳，自动处理镜头重叠；
3. 校验 `composition` 是否已在 `src/Root.tsx` 注册、`mode` 是否合法、`fps` 是否为 30、每个 `item.id` 是否只含字母/数字/下划线/短横线（写错会直接报错，而不是静默渲出空白卡或让 id 穿越目录）；
4. 校验 `broll_video` 必须位于 `work/media/` 且只用于 `top_card` / `arch_pip`，并拦截非法 `broll_fit` / `broll_fade`；
5. 把 `NewsSpotlight` 的本地截图复制到 `public/media/`，并纳入镜头缓存指纹；
6. 为每个镜头渲染 1 张主视觉展开帧（约 65% 进度帧），并自动拼成 `work/preview_grid.png`（每格顶部自带时间区间、模式与触发句标注）。

**【人工确认卡点】**：将 `work/preview_grid.png` 展示给用户确认文案、排版与触发时机。若用户指出某张卡需修改，直接改 `work/storyboard.json` 后重跑 `--preview`。

**审片必须先过一遍视觉模型**（禁止只靠像素统计或肉眼想象）：

```bash
# 用你手边的视觉模型工具（vision 类 skill / 多模态 API）看这张图，参考提问：
# 这是分镜审片图。逐格回答：1) 格子上方标注是否完整；2) 卡内文字有没有被裁切/溢出/重叠；
# 3) 哪格最空、哪格最挤。按格子编号，只报看到的。
<your-vision-cli> work/preview_grid.png
```

视觉模型报出的问题改完再跑 `--preview` 复看一次；模型说"没发现"才算过。

### Step 4：增量缓存渲染透明短片
用户确认预览图无误后，执行：
```bash
node scripts/02_preflight_render.mjs --render
```
基于 MD5 内容哈希缓存，仅渲染新增或修改过的镜头，产出局部透明 ProRes 4444 短片至 `work/cache/`。

缓存键 = `composition + renderProps + src 代码指纹`：改了模板 TSX 会自动失效重渲，不会悄悄复用旧画面。渲染子进程的 `TEMP/TMP` 被强制指到 `work/.tmp`，绕开 Windows 上「Remotion 自带 ffmpeg 写系统临时目录被拒（write EOF / Permission denied）」的坑。

### Step 5：FFmpeg 准无损贴片 + B-roll + 自动左下角缩人像
```bash
python scripts/03_ffmpeg_compose.py "<开拍粗剪视频路径.mp4>" "output_for_kaipai.mp4"
```
产出 `-crf 14` 准无损画质、Rec.709 色彩锁死、`-c:a copy` 音频零重编码的 `output_for_kaipai.mp4`，用户直接拖回开拍加字幕模板与 BGM 即可发布。

脚本会额外做三件事：合成前用 `config.json` 的 `subtitle_no_fly_y` 断言动效底边未侵入字幕禁飞区（越界直接退出并提示调 `stage_y` / `pip_y` / `pip_size`）；源片无音轨时自动降级为 `-an` 而不是报错；分镜声明了 `broll_video` 时，先叠加静音 B-roll（`crop` / `fit` + 淡入淡出 + 圆角遮罩），再把透明 HUD 盖在 B-roll 之上。

**人像窗裁到头顶是常见翻车**：机位因人而异，别手猜 `center_x` / `center_y`。用视觉模型量一次：

```bash
python scripts/04_face_hint.py "<开拍粗剪视频路径.mp4>" --write   # 量出头部中心，写回 config.json
python scripts/03_ffmpeg_compose.py "<开拍粗剪视频路径.mp4>" "output_for_kaipai.mp4"
```

`config.json` 的 `speaker_crop` 现在支持中心点写法：`{"center_x":0.57,"center_y":0.60,"size":0.95}`（`center_*` 是占比，`size` 是占画面宽度的比例）。旧的 `x_ratio/y_ratio/w_ratio` 仍然可用。

未配置 `--vision-cmd` / `VISION_CLI` 时，`04_face_hint.py` 会保留抽帧图片（`work/face_hint_frame.jpg`）并打印手动改 `center_x` / `center_y` / `size` 的指引，正常退出，不会报错中断。

### Step 6：成片抽帧复核（发布前最后一道）

```bash
ffmpeg -y -ss <任一动效镜头中间秒数> -i output_for_kaipai.mp4 -frames:v 1 -vf "scale=720:-2" work/qa_final.jpg
# 再用视觉模型看这张图，逐条问：1) 人脸是否完整；2) 人像窗与卡片是否重叠；
# 3) 有没有文字被裁切；4) 底部字幕区是否干净。
```

`arch_pip` 镜头还要单独放大看小人像窗（`--zoom` 或 `crop` 出小图再问），确认构图不偏上/偏下。
