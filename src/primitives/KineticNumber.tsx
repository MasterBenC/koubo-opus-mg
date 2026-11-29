import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AccentKey, TOKENS } from '../tokens';

export interface KineticNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  startFrame?: number;
  durationInFrames?: number;
  label?: string;
  accent?: AccentKey;
  fontSize?: number;
  align?: 'left' | 'center';
}

/**
 * 数字递增 + 单位强调弹跳。所有变化由 frame 计算，可被 Remotion 离线渲染。
 */
export const KineticNumber: React.FC<KineticNumberProps> = ({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  startFrame = 4,
  durationInFrames = 26,
  label = '',
  accent = 'emerald',
  fontSize = 112,
  align = 'left',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ac = TOKENS.accents[accent];

  const progress = interpolate(
    frame,
    [startFrame, startFrame + durationInFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }
  );
  const current = value * progress;
  const formatted = current.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const entrance = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: TOKENS.spring.smooth,
  });
  const unitBounce = spring({
    frame: Math.max(0, frame - startFrame - durationInFrames),
    fps,
    config: TOKENS.spring.snappy,
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        opacity: entrance,
        transform: `translateY(${interpolate(entrance, [0, 1], [18, 0])}px)`,
      }}
    >
      {label && (
        <div
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: ac.main,
            textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          {label}
        </div>
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 10,
          color: TOKENS.colors.textPrimary,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.045em',
          textShadow: `0 0 44px ${ac.glow}`,
          lineHeight: 1.02,
        }}
      >
        {prefix && (
          <span style={{ fontSize: fontSize * 0.55, color: ac.main, fontWeight: 700 }}>
            {prefix}
          </span>
        )}
        <span style={{ fontSize, fontWeight: 800 }}>{formatted}</span>
        {suffix && (
          <span
            style={{
              display: 'inline-block',
              fontSize: fontSize * 0.48,
              fontWeight: 800,
              color: ac.main,
              transform: `scale(${1 + 0.14 * unitBounce}) translateY(${-4 * unitBounce}px)`,
              transformOrigin: '0% 80%',
            }}
          >
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};
