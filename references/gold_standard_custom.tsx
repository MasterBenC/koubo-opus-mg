import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../src/primitives/GlassPanel';
import { SafeStage } from '../src/primitives/SafeStage';
import { StageMode, TOKENS } from '../src/tokens';

/**
 * 10% 高光定制组件标杆范例（给 DeepSeek V4.1 模仿的视觉基准）：
 * 注意：本文件在 references/ 下，故 import 前缀是 '../src/'；
 *       复制到 src/custom/ 后必须改成 '../primitives/...'、'../tokens'（见 src/custom/README.md）。
 * 1. 严禁 CSS transition / @keyframes；
 * 2. 必须套用 SafeStage + GlassPanel + TOKENS；
 * 3. 保持 30%+ 留白、1px 微边、等宽数字、错峰入场。
 */
export const GoldStandardCustomDemo: React.FC<{
  mode: StageMode;
  headline: string;
}> = ({ mode = 'arch_pip', headline = '收益与风险不对称结构' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, height } = TOKENS.stage[mode];

  const bar1 = spring({ frame: Math.max(0, frame - 8), fps, config: TOKENS.spring.smooth });
  const bar2 = spring({ frame: Math.max(0, frame - 18), fps, config: TOKENS.spring.smooth });

  return (
    <SafeStage mode={mode}>
      <GlassPanel width={width} height={height} accent="cyan">
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.18em', color: TOKENS.colors.cyan }}>
          CUSTOM VISUALIZATION
        </div>
        <div style={{ fontSize: 36, fontWeight: 700, color: TOKENS.colors.textPrimary, marginTop: 8, marginBottom: 40 }}>
          {headline}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div>
            <div style={{ fontSize: 22, color: TOKENS.colors.textMuted, marginBottom: 10 }}>潜在上行空间</div>
            <div style={{ height: 42, width: `${bar1 * 88}%`, borderRadius: 12, background: TOKENS.colors.emerald }} />
          </div>
          <div>
            <div style={{ fontSize: 22, color: TOKENS.colors.textMuted, marginBottom: 10 }}>锁定下行风险</div>
            <div style={{ height: 42, width: `${bar2 * 24}%`, borderRadius: 12, background: TOKENS.colors.alert }} />
          </div>
        </div>
      </GlassPanel>
    </SafeStage>
  );
};
