# src/custom/ —— 10% 定制逃生舱

只有确认 5 个内置模板（ArchFlow / MetricImpact / SplitCompare / StepLadder / CodeSpotlight）
都套不上的**极特殊高光镜头**，才允许在这里写定制 TSX。

步骤：

1. 复制 `references/gold_standard_custom.tsx` 到本目录，重命名（如 `YourName.tsx`）；
2. 把 import 前缀 `../src/` 改成 `../`：
   ```ts
   import { GlassPanel } from '../primitives/GlassPanel';
   import { SafeStage } from '../primitives/SafeStage';
   import { StageMode, TOKENS } from '../tokens';
   ```
3. 强制约束（`02_preflight_render.mjs` 会跑 `tsc --noEmit`，违反红线会直接编译不过或被 HMR 审片图暴露）：
   - 必须包 `<SafeStage mode={mode}>`，禁止改画布尺寸；
   - 只用 `TOKENS` 里的颜色/字体，禁止 Emoji、白底、亮黄渐变、高饱和硬边框；
   - 动画只能由 `useCurrentFrame()` + `spring()` / `interpolate()` 驱动，
     禁止 CSS `transition`、`@keyframes`、`setInterval`、`requestAnimationFrame`。
4. 在 `src/Root.tsx` 注册 `<Composition id="YourName" ... calculateMetadata={dynamicMeta} />`；
5. `node scripts/02_preflight_render.mjs --preview` —— 未注册的 composition id 会被直接拦下。
