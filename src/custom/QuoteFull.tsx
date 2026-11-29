import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TOKENS } from '../tokens';

export interface QuoteLine {
  prefix: string;
  emphasis: string;
  color: 'muted' | 'emerald' | 'alert';
}

export interface QuoteFullProps {
  mode?: 'full';
  durationInFrames?: number;
  beatFrames?: number[];
  eyebrow?: string;
  lines?: QuoteLine[];
  watermark?: string;
}

const COLORS: Record<string, string> = {
  muted: '#94A3B8',
  emerald: TOKENS.colors.emerald,
  alert: TOKENS.colors.alert,
};

const Line: React.FC<{ line: QuoteLine; frame: number; start: number; fps: number }> = ({
  line,
  frame,
  start,
  fps,
}) => {
  const reveal = interpolate(frame, [start, start + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const caretOn = frame >= start - 2 && frame <= start + 26;
  const color = COLORS[line.color];
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'baseline', whiteSpace: 'nowrap' }}>
      <div
        style={{
          fontSize: 62,
          fontWeight: 800,
          letterSpacing: '-0.01em',
          lineHeight: 1.5,
          color: line.color === 'muted' ? '#CBD5E1' : TOKENS.colors.textPrimary,
          clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`,
        }}
      >
        {line.prefix}
        <span
          style={{
            color,
            textShadow: `0 0 44px ${color}66`,
            borderBottom: `3px solid ${color}55`,
            paddingBottom: 2,
          }}
        >
          {line.emphasis}
        </span>
      </div>
      <div
        style={{
          width: 6,
          height: 58,
          marginLeft: 6,
          backgroundColor: color,
          opacity: caretOn && Math.floor(frame / 8) % 2 === 0 ? 0.9 : 0,
        }}
      />
    </div>
  );
};

/** 节点 6：全屏金句定格卡，三行大字逐行敲入，留屏至话音落定。 */
export const QuoteFull: React.FC<QuoteFullProps> = ({
  beatFrames = [0, 60, 120],
  eyebrow = 'TAKEAWAY · 一句话',
  lines = [
    { prefix: '基建时代，建起来就是', emphasis: '政绩', color: 'muted' },
    { prefix: '算力时代，用起来才是', emphasis: '资产', color: 'emerald' },
    { prefix: '用不起来，就是按秒计费的', emphasis: '负债', color: 'alert' },
  ],
  watermark = '算力下半场 · 2025',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;
  const inP = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: TOKENS.colors.bgDeep,
        backgroundImage: [
          'radial-gradient(ellipse 85% 45% at 50% 42%, rgba(6,182,212,0.10), transparent 70%)',
          'radial-gradient(ellipse 60% 30% at 50% 92%, rgba(16,185,129,0.08), transparent 70%)',
          'radial-gradient(rgba(148,163,184,0.10) 1px, transparent 1px)',
        ].join(', '),
        backgroundSize: '100% 100%, 100% 100%, 34px 34px',
        fontFamily: TOKENS.font.sans,
        overflow: 'hidden',
        padding: '0 60px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 40,
          top: 250,
          fontSize: 320,
          lineHeight: 1,
          color: 'rgba(6,182,212,0.08)',
          fontFamily: 'Georgia, serif',
          opacity: inP,
        }}
      >
        &ldquo;
      </div>

      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: '0.3em',
          color: TOKENS.colors.cyan,
          opacity: inP,
          marginBottom: 46,
          paddingLeft: 6,
        }}
      >
        {eyebrow}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
        {lines.slice(0, 3).map((ln, i) => (
          <Line key={i} line={ln} frame={frame} start={b(i) + 4} fps={fps} />
        ))}
      </div>

      <div
        style={{
          marginTop: 70,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          opacity: interpolate(frame, [b(2) + 26, b(2) + 46], [0, 0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{ width: 64, height: 2, backgroundColor: 'rgba(148,163,184,0.5)' }} />
        <div style={{ fontSize: 20, letterSpacing: '0.2em', color: 'rgba(148,163,184,0.7)' }}>{watermark}</div>
      </div>
    </div>
  );
};
