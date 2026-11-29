import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { AccentKey, StageMode, TOKENS } from '../tokens';

export interface SubMetric {
  label: string;
  value: string;
}

export interface MetricImpactProps {
  mode: StageMode;
  durationInFrames?: number;
  eyebrow?: string;
  title: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  deltaLabel?: string;
  progressPct?: number;
  accent?: AccentKey;
  subMetrics?: SubMetric[];
}

export const MetricImpact: React.FC<MetricImpactProps> = ({
  mode = 'top_card',
  eyebrow = 'KEY METRIC',
  title,
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  deltaLabel,
  progressPct = 78,
  accent = 'emerald',
  subMetrics = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const ac = TOKENS.accents[accent];

  const countProgress = interpolate(frame, [4, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const easedCount = 1 - Math.pow(1 - countProgress, 3);
  const currentNum = value * easedCount;
  const formatted = currentNum.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const barSp = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: TOKENS.spring.smooth,
  });

  return (
    <SafeStage mode={mode}>
      <GlassPanel width={stageW} height={stageH} accent={accent} padding="36px 44px">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <span
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: ac.main,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </span>
          {deltaLabel && (
            <span
              style={{
                padding: '6px 16px',
                borderRadius: 999,
                fontSize: 18,
                fontWeight: 700,
                color: ac.main,
                backgroundColor: ac.soft,
                border: `1px solid ${ac.border}`,
                opacity: interpolate(frame, [14, 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
              }}
            >
              {deltaLabel}
            </span>
          )}
        </div>

        <div
          style={{
            fontSize: 32,
            fontWeight: 600,
            color: TOKENS.colors.textSecondary,
            marginBottom: 18,
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: 112,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: '-0.04em',
            fontVariantNumeric: 'tabular-nums',
            color: TOKENS.colors.textPrimary,
            textShadow: `0 0 42px ${ac.glow}`,
            display: 'flex',
            alignItems: 'baseline',
            gap: 8,
            marginBottom: 28,
          }}
        >
          {prefix && <span style={{ fontSize: 64, color: ac.main }}>{prefix}</span>}
          <span>{formatted}</span>
          {suffix && <span style={{ fontSize: 54, color: ac.main }}>{suffix}</span>}
        </div>

        <div
          style={{
            width: '100%',
            height: 10,
            borderRadius: 999,
            backgroundColor: 'rgba(148, 163, 184, 0.16)',
            overflow: 'hidden',
            marginBottom: 34,
          }}
        >
          <div
            style={{
              width: `${Math.min(100, Math.max(4, progressPct)) * barSp}%`,
              height: '100%',
              borderRadius: 999,
              background: `linear-gradient(90deg, ${TOKENS.colors.cyan}, ${ac.main})`,
              boxShadow: `0 0 18px ${ac.glow}`,
            }}
          />
        </div>

        {subMetrics.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.min(3, subMetrics.length)}, 1fr)`,
              gap: 18,
              marginTop: 'auto',
            }}
          >
            {subMetrics.slice(0, 3).map((m, i) => {
              const sp = spring({
                frame: Math.max(0, frame - (16 + i * 5)),
                fps,
                config: TOKENS.spring.smooth,
              });
              return (
                <div
                  key={i}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 16,
                    backgroundColor: TOKENS.colors.bgSurface,
                    border: `1px solid ${TOKENS.colors.borderMuted}`,
                    opacity: sp,
                    transform: `translateY(${interpolate(sp, [0, 1], [18, 0])}px)`,
                  }}
                >
                  <div style={{ fontSize: 18, color: TOKENS.colors.textMuted, marginBottom: 6 }}>
                    {m.label}
                  </div>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 700,
                      color: TOKENS.colors.textPrimary,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {m.value}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassPanel>
    </SafeStage>
  );
};
