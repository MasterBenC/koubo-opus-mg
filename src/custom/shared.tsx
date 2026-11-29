import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TOKENS } from '../tokens';

/** 统一深蓝黑底 + 青色点阵 + 顶部聚光，用于 full 模式全屏镜头 */
export const FullBackdrop: React.FC<{
  accent?: string;
  grid?: boolean;
  children: React.ReactNode;
  padding?: string;
}> = ({ accent = TOKENS.colors.cyan, grid = true, children, padding = '96px 84px 220px' }) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: TOKENS.colors.bgDeep,
        backgroundImage: [
          `radial-gradient(ellipse 78% 46% at 50% 6%, ${accent}22, transparent 70%)`,
          `radial-gradient(ellipse 60% 40% at 50% 100%, rgba(6,182,212,0.08), transparent 70%)`,
          grid ? 'radial-gradient(rgba(148,163,184,0.14) 1px, transparent 1px)' : 'none',
        ].join(', '),
        backgroundSize: grid ? '100% 100%, 100% 100%, 32px 32px' : '100% 100%, 100% 100%',
        fontFamily: TOKENS.font.sans,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          padding,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** 顶部小标签（英文大写 + 中文），统一所有镜头的信息层级 */
export const Kicker: React.FC<{ text: string; color?: string; opacity?: number }> = ({
  text,
  color = TOKENS.colors.cyan,
  opacity = 1,
}) => (
  <div
    style={{
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: '0.26em',
      color,
      opacity,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
    }}
  >
    <span style={{ width: 26, height: 3, backgroundColor: color, borderRadius: 2 }} />
    {text}
  </div>
);

/** 画面主标题：一行大字，行高紧凑 */
export const BigTitle: React.FC<{
  text: string;
  size?: number;
  color?: string;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({ text, size = 64, color = TOKENS.colors.textPrimary, opacity = 1, style }) => (
  <div
    style={{
      fontSize: size,
      fontWeight: 800,
      lineHeight: 1.22,
      letterSpacing: '-0.01em',
      color,
      opacity,
      ...style,
    }}
  >
    {text}
  </div>
);

/** 小胶囊标签 */
export const Chip: React.FC<{
  text: string;
  color: string;
  bg?: string;
  size?: number;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({ text, color, bg, size = 22, opacity = 1, style }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 16px',
      borderRadius: 999,
      fontSize: size,
      fontWeight: 700,
      letterSpacing: '0.04em',
      color,
      backgroundColor: bg ?? `${color}1f`,
      border: `1px solid ${color}55`,
      opacity,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {text}
  </div>
);

/** 把 beatFrames 数组转成「第 i 个节拍的入场进度 0..1」 */
export const useBeatProgress = (beatFrames?: number[]) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beats = beatFrames && beatFrames.length ? beatFrames : [0];
  const at = (i: number, delay = 0) => {
    const b = beats[Math.min(i, beats.length - 1)] ?? 0;
    return spring({ frame: Math.max(0, frame - b - delay), fps, config: TOKENS.spring.snappy });
  };
  const raw = (i: number) => beats[Math.min(i, beats.length - 1)] ?? 0;
  return { at, raw, frame, beats };
};

/** 数字滚动：从 0 到 value */
export const useCount = (value: number, startFrame: number, durFrames = 26) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [startFrame, startFrame + durFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eased = 1 - Math.pow(1 - p, 3);
  return value * eased;
};
