import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { StageMode, TOKENS } from '../tokens';

export interface DocLine {
  text: string;
  accent?: 'cyan' | 'emerald' | 'alert';
  note?: string;
}

export interface SourceDocCardProps {
  mode: StageMode;
  durationInFrames?: number;
  beatFrames?: number[];
  eyebrow?: string;
  masthead?: string;
  dateText?: string;
  headline?: string;
  lines?: DocLine[];
  source?: string;
}

/**
 * 节点 1：画中画「原文摘录卡」。
 * 深黑半透明纸面 + 随语速逐拍扫出的青色荧光高亮条，最后一条风险句转暗红。
 */
export const SourceDocCard: React.FC<SourceDocCardProps> = ({
  mode = 'arch_pip',
  beatFrames = [0, 60, 120, 180],
  eyebrow = 'SOURCE DOCUMENT',
  masthead = '学习时报',
  dateText = '2025.11.25',
  headline = '算力供给要避免「一哄而上」',
  lines = [],
  source = '中央党校《学习时报》· 2025 年 11 月 25 日',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const beat = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;

  const headIn = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });
  const panelIn = spring({ frame, fps, config: TOKENS.spring.smooth });

  return (
    <SafeStage mode={mode}>
      <div style={{ width: stageW, height: stageH, display: 'flex', alignItems: 'center' }}>
        <GlassPanel width={stageW} height={stageH - 36} padding="40px 44px">
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* 报头 */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, opacity: panelIn }}>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: '0.22em',
                  color: TOKENS.colors.cyan,
                }}
              >
                {eyebrow}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                marginTop: 18,
                paddingBottom: 14,
                borderBottom: `2px solid ${TOKENS.colors.cyan}`,
                opacity: headIn,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                <div
                  style={{
                    fontSize: 44,
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    color: TOKENS.colors.textPrimary,
                  }}
                >
                  {masthead}
                </div>
                <div
                  style={{
                    fontSize: 18,
                    color: TOKENS.colors.textMuted,
                    letterSpacing: '0.08em',
                    fontFamily: TOKENS.font.mono,
                  }}
                >
                  {dateText}
                </div>
              </div>
              <div style={{ fontSize: 15, color: TOKENS.colors.textMuted, letterSpacing: '0.1em' }}>
                原文摘录 / EXCERPT
              </div>
            </div>

            {/* 标题 */}
            <div
              style={{
                marginTop: 26,
                fontSize: 42,
                fontWeight: 800,
                lineHeight: 1.3,
                color: TOKENS.colors.textPrimary,
                opacity: headIn,
                transform: `translateY(${interpolate(headIn, [0, 1], [10, 0])}px)`,
              }}
            >
              <span style={{ color: TOKENS.colors.cyan }}>《</span>
              {headline}
              <span style={{ color: TOKENS.colors.cyan }}>》</span>
            </div>

            {/* 摘句行：随节拍扫出高亮 */}
            <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16, flex: 1 }}>
              {lines.map((ln, i) => {
                const accent = ln.accent ?? 'cyan';
                const ac = TOKENS.accents[accent];
                const b = beat(i);
                const appear = spring({
                  frame: Math.max(0, frame - b),
                  fps,
                  config: TOKENS.spring.snappy,
                });
                const sweep = interpolate(frame, [b + 2, b + 16], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <div
                    key={i}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 16,
                      padding: '14px 18px',
                      borderRadius: 12,
                      backgroundColor: 'rgba(255,255,255,0.025)',
                      border: `1px solid rgba(148,163,184,0.14)`,
                      opacity: appear,
                      transform: `translateX(${interpolate(appear, [0, 1], [-16, 0])}px)`,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${sweep * 100}%`,
                        background: `linear-gradient(90deg, ${ac.soft}, ${ac.soft} 60%, transparent)`,
                        borderLeft: `3px solid ${ac.main}`,
                      }}
                    />
                    <div
                      style={{
                        position: 'relative',
                        fontFamily: TOKENS.font.mono,
                        fontSize: 17,
                        fontWeight: 700,
                        color: ac.main,
                        width: 26,
                      }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </div>
                    <div
                      style={{
                        position: 'relative',
                        fontSize: 29,
                        fontWeight: 700,
                        lineHeight: 1.36,
                        color: TOKENS.colors.textPrimary,
                        flex: 1,
                      }}
                    >
                      {ln.text}
                    </div>
                    {ln.note ? (
                      <div
                        style={{
                          position: 'relative',
                          fontSize: 17,
                          color: ac.main,
                          fontWeight: 700,
                          opacity: sweep,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ln.note}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                marginTop: 8,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 16,
                color: 'rgba(148, 163, 184, 0.72)',
                letterSpacing: '0.04em',
              }}
            >
              <span>{source}</span>
              <span style={{ fontFamily: TOKENS.font.mono }}>LEARNING TIMES</span>
            </div>
          </div>
        </GlassPanel>
      </div>
    </SafeStage>
  );
};
