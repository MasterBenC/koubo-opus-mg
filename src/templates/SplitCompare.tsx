import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { AccentKey, StageMode, TOKENS } from '../tokens';

export interface CompareColumn {
  tag: string;
  title: string;
  accent: AccentKey;
  points: string[];
}

export interface SplitCompareProps {
  mode: StageMode;
  durationInFrames?: number;
  eyebrow?: string;
  headline: string;
  left: CompareColumn;
  right: CompareColumn;
}

export const SplitCompare: React.FC<SplitCompareProps> = ({
  mode = 'top_card',
  eyebrow = 'STRUCTURAL COMPARISON',
  headline,
  left,
  right,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;

  const renderCol = (col: CompareColumn, baseDelay: number, isHighlight: boolean) => {
    const ac = TOKENS.accents[col.accent || 'cyan'];
    const colSp = spring({
      frame: Math.max(0, frame - baseDelay),
      fps,
      config: TOKENS.spring.smooth,
    });

    return (
      <div
        style={{
          flex: 1,
          padding: '24px 24px',
          borderRadius: 20,
          background: isHighlight ? TOKENS.colors.bgSurfaceActive : TOKENS.colors.bgSurface,
          border: `1px solid ${isHighlight ? ac.border : TOKENS.colors.borderMuted}`,
          boxShadow: isHighlight ? `0 0 28px ${ac.glow}` : 'none',
          opacity: colSp,
          transform: `translateY(${interpolate(colSp, [0, 1], [24, 0])}px)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            alignSelf: 'flex-start',
            padding: '4px 12px',
            borderRadius: 8,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: ac.main,
            backgroundColor: ac.soft,
          }}
        >
          {col.tag}
        </div>
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: TOKENS.colors.textPrimary,
            marginBottom: 6,
          }}
        >
          {col.title}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {col.points.slice(0, 4).map((pt, idx) => {
            const pSp = spring({
              frame: Math.max(0, frame - (baseDelay + 8 + idx * 6)),
              fps,
              config: TOKENS.spring.smooth,
            });
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 12,
                  backgroundColor: 'rgba(6, 11, 22, 0.58)',
                  borderLeft: `3px solid ${ac.main}`,
                  opacity: pSp,
                  transform: `translateX(${interpolate(pSp, [0, 1], [-12, 0])}px)`,
                }}
              >
                <span
                  style={{
                    fontSize: 22,
                    lineHeight: 1.38,
                    color: isHighlight ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary,
                    fontWeight: isHighlight ? 600 : 400,
                  }}
                >
                  {pt}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <SafeStage mode={mode}>
      <GlassPanel width={stageW} height={stageH} padding="32px 38px">
        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: TOKENS.colors.cyan,
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              fontSize: 36,
              fontWeight: 700,
              color: TOKENS.colors.textPrimary,
              letterSpacing: '-0.02em',
            }}
          >
            {headline}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 22, flex: 1 }}>
          {renderCol(left, 4, false)}
          {renderCol(right, 14, true)}
        </div>
      </GlassPanel>
    </SafeStage>
  );
};
