# koubo-opus-mg

专为口播视频「**开拍粗剪 → 本地画中画动效 → 开拍精修字幕/BGM**」SOP 设计的专项 Agent Skill，针对 **DeepSeek V4.1** 锁定 Opus 5.5 级暗色流光视觉品质。

![10 格分镜审片拼图](examples/preview.jpg)

> 一条 3 分半的真人出镜口播，做成「上方动画卡 + 左下角圆角人像窗」的竖屏知识视频：
> 本地 ASR 切句 → 台词锚点绑定 → Remotion 渲透明动效 → FFmpeg 准无损贴片。
> 全程本地，不上传素材，不烧字幕。

## 安装

推荐用 skills CLI 安装到你的 Agent skills 目录：

```bash
npx skills add MasterBenC/koubo-opus-mg
```

也可以手动 clone（例：`~/.agents/skills/koubo-opus-mg`）：

```bash
git clone https://github.com/MasterBenC/koubo-opus-mg.git ~/.agents/skills/koubo-opus-mg
cd ~/.agents/skills/koubo-opus-mg && npm install && pip install -r requirements.txt
```

## 一次初始化（3 分钟）

确保本地已安装 `Python 3.10+`、`Node.js 18+` 和 `ffmpeg`（已加入系统 PATH），进入目录执行：

```bash
pip install -r requirements.txt
npm install
```

`02_preflight_render.mjs` 调用 Python 时优先读环境变量 `PYTHON_BIN`，未设置则自动探测 `python3` / `python`。

## 每次剪片 4 步走

1. **本地零成本短句对轨**
   ```bash
   python scripts/01_local_asr.py "你的开拍粗剪.mp4"
   ```
2. **让 Agent 对照 `work/asr_segments.json` + 口播原稿写出 `work/storyboard.json`**（可直接参考 `work/storyboard.example.json`）。
3. **15 秒审片拼图 → 确认无误后增量缓存渲染透明素材**
   ```bash
   node scripts/02_preflight_render.mjs --preview
   # 看一眼 work/preview_grid.png 确认无误后：
   node scripts/02_preflight_render.mjs --render
   ```
4. **FFmpeg 准无损合片（自动左下角缩人像 + 音频直通）**
   ```bash
   python scripts/03_ffmpeg_compose.py "你的开拍粗剪.mp4" "output_for_kaipai.mp4"
   ```

## 内置画面件：5 个模板 + 7 个定制组件

**模板**（JSON 填参即可，详见 `docs/templates.md`）
`ArchFlow` 架构图 / `MetricImpact` 大数字 / `SplitCompare` 双栏 / `StepLadder` 步骤 / `CodeSpotlight` 代码窗

**定制组件**（`src/custom/` 下 7 个组件为随仓库提供的**内置定制示例**，可直接填参用，详见 `docs/components.md`）
`SourceDocCard` 原文摘录卡 / `CapitalCompare` 双栏链路对比 / `LatencyWall` 时延墙 /
`DepreciationFull` 折旧曲线+负值计费器 / `BleedCard` 沉没成本 / `PolicyShift` 政策三态卡 / `QuoteFull` 全屏金句

其中 `DepreciationFull` 与 `QuoteFull` 是 **full 模式**（1080×1920 整幅，不缩人像），
其余 5 个定制组件走 `arch_pip`（左下角圆角人像窗 + 深色舞台）。

## 三种版式（mode）

| mode | 尺寸 | 用法 |
|---|---|---|
| `top_card` | 892×640 | 上半屏轻卡（`x=48, y=180`）：数字指标、短对比、步骤拆解、轻要点；原片人像保持全屏不遮挡 |
| `arch_pip` | 892×920 | 卡片镜头：先把画面压暗成深色舞台，人像裁成左下角圆角窗，卡片停在中上屏 |
| `full` | 1080×1920 | 全屏镜头：整幅盖住画面（折旧曲线、金句定格），组件内部自己给底部字幕留空 |

## 节拍绑定：beats

分镜单里每个镜头可写 `beats: ["S31","S34","S36"]`（短句编号），preflight 会换算成
相对帧号注入 `beatFrames`，组件按它出场——画面比台词早 0.12 秒，绝不晚于台词。

```json
{ "id": "c05", "mode": "full", "composition": "DepreciationFull",
  "start_seg": "S31", "end_seg": "S38",
  "beats": ["S31", "S34", "S36", "S37", "S38"],
  "props": { "title": "同样一笔钱，命完全不一样" } }
```

## 机位微调
首次合成后若左下角圆角人像构图稍偏，调整 `config.json` 中的 `speaker_crop`：`center_x` / `center_y` 是头部中心占画面宽/高的比例，`size` 是裁切边长占画面宽度的比例。只需重跑第 4 步（约 30–50 秒），无需重渲任何动效。

旧配置里的 `x_ratio` / `y_ratio` / `w_ratio` 仍然向后兼容；新配置建议统一用 `center_x` / `center_y` / `size`。

## 模型（ASR）
优先级：`config.json` 的 `asr.model_path` → `work/models/<model_size>/` → HuggingFace 缓存 → 联网下载（`hf-mirror.com`）。

本机可直接用的本地模型（不通外网也能跑）：

```jsonc
// 高质量 + 快（推荐），CPU int8 约 190s 音频 2–3 分钟
"model_size": "large-v3-turbo",
"model_path": ""   // 留空 = 自动找 HF 缓存；离线机器填本地 faster-whisper 模型目录（含 model.bin 的那层）

// 轻量
"model_size": "small",
"model_path": "work/models/faster-whisper-small"
```

也可以把模型目录放成 `work/models/small/`，留空 `model_path` 即自动识别。

`asr.initial_prompt` 默认留空，不注入任何领域热词。需要做题材偏置时再按当期口播填写；算力专题的原热词示例保留在 `examples/suanli-initial-prompt.txt`，可复制改写。


## 示例：算力那期（10 个镜头 / 6 个台词锚点）

`examples/` 是完整一期的可复用样板：

- `suanli-storyboard.json`：原文摘录 → 双栏对比 → 时延墙 → 折旧曲线+计费器 → 沉没成本 → 政策三态 → 金句定格
- `suanli-initial-prompt.txt`：算力专题的 ASR 领域热词参考（默认配置不启用，按需复制到 `config.json`）
- `build_board.py`：读 `work/asr_segments.json`，用「台词前缀」自动解析短句编号并生成分镜单（换一期只改文案，不用手动对编号）
- `preview.jpg`：对应的 10 格审片拼图

## 参考文档
- `docs/templates.md`：5 个模板的全部 props 字段 + 可直接照抄的 JSON 示例（写分镜单前必读）。
- `docs/components.md`：7 个定制组件（原文摘录卡 / 双栏链路对比 / 时延墙 / 折旧曲线+计费器 / 沉没成本 / 政策三态卡 / 全屏金句）的 props 与适用台词。
- `src/custom/README.md`：10% 定制组件的写法与注册流程。

## 实测基线（2026-11，本机 Windows / Python 3.14 / Node 24 / ffmpeg 8.1）

| 环节 | 结果 |
|---|---|
| `tsc --noEmit` | 通过（0 error） |
| 5 模板 × 2 模式 `remotion still` | 7 张全部渲出，无裁切（内容 bbox 距边 ≥4px） |
| `--render` 透明 ProRes 4444 | 7 段全部产出，`yuva444p12le`，alpha 正常 |
| `01` 真实 3 分钟口播 ASR | 77 条 2–4 秒短句，耗时约 2 分钟（CPU small/int8）；`merge_short_sec=0.8` 实测可把 0.2 秒碎句并回前一句 |
| `03` 合片（1080×1920，ratio=1） | 190.6s 成片，时长与源片逐帧一致，音频 aac 直通 |
| `03` 合片（544×960，ratio=0.5） | 缩放路径正确：卡片/人像窗/压暗同步缩半 |
| 校验分支 | 未注册 composition / 非法 mode / fps≠30 均报错并给出可读原因 |
| 真实成片抽帧 QA | top_card 镜头字幕区与源片零差异（<2）；arch_pip 镜头整帧压暗、左下角人像窗亮度正常 |


## 常见故障

| 现象 | 原因 / 处理 |
|---|---|
| `Invalid file index N in filtergraph` | 旧版 `03_ffmpeg_compose.py` 的输入索引 bug，已修（改为按 `-i` 计数）。仍报错说明用的是旧副本。 |
| `JSONDecodeError: Unexpected UTF-8 BOM` | 已修：脚本用 `utf-8-sig` 读 json。若仍报，检查是否还有别处覆盖了 json。 |
| `Stream map '' matches no streams` | 源片没有音轨；新版自动降级为 `-an` 并打印提示。 |
| `未注册的 composition` | `composition` 名与 `src/Root.tsx` 里的 `<Composition id="...">` 不一致。 |
| `storyboard.fps=xx 与 ... fps=30 不一致` | 模板写死 30fps，把 `storyboard.json` 的 `fps` 改成 30。 |
| `布局越界: ... 侵入字幕禁飞区` | 调小 `config.json` 的 `stage_y` / `pip_y` / `pip_size`。 |
| `npx tsc --noEmit` 报模块找不到 | 没执行 `npm install`。 |
| `Error: write EOF` 或 `FFmpeg quit ... Permission denied`（渲染中途） | Remotion 自带 ffmpeg 往系统 `%TEMP%` 写中间文件被拦。`02_preflight_render.mjs` 已自动把子进程 `TEMP/TMP` 指到 `work/.tmp`；手敲 `npx remotion render` 时自行设 `$env:TEMP`。 |
| `TypeError: open() got an unexpected keyword argument 'metadata_errors'` | faster-whisper 与 PyAV ≥15 不兼容；`01_local_asr.py` 已改为用 numpy 直读 wav，不再走 PyAV。 |
| ASR 卡住不动（CPU 几乎不走） | 在联网校验/下载 HF 权重。把 `config.json` 的 `asr.model_path` 指向本地模型目录，或让权重预先下好。 |
| 切出 0.2 秒碎句（单独一个「O」「的鬼」） | `config.json` 设 `asr.merge_short_sec: 0.8` 重跑第 1 步（编号会变，分镜单要重绑）。 |
| `npm install` 提示 esbuild 未跑 postinstall | 跑 `npm approve-scripts esbuild`（或 `npm rebuild esbuild`）；缺二进制时 remotion 会报 bundler 错误。 |


