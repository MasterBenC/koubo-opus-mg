import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Percent, Server, Wrench, Zap } from 'lucide-react';
import { TOKENS } from '../tokens';

export interface DepreciationFullProps {
  mode?: 'full';
  durationInFrames?: number;
  beatFrames?: number[];
  eyebrow?: string;
  title?: string;
  greenLabel?: string;
  greenNote?: string;
  redLabel?: string;
  redNote?: string;
  counterTitle?: string;
  tags?: string[];
}

const W = 912;
const H = 720;
const YS = 1.54;

const fmt = (v: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TILE_ICONS = [Zap, Wrench, Percent];

/**
 * 节点 4：全屏切入（核心锚点）。
 * 上：双折线（翠绿传统基建 20–30 年折旧 / 暗红智算中心断崖折旧）
 * 中：三笔同时在跑的钱（电费 / 运维 / 融资利息）
 * 下：红色负值计费器，持续跳负数
 */
export const DepreciationFull: React.FC<DepreciationFullProps> = ({
  beatFrames = [0, 90, 150, 180],
  eyebrow = 'DEPRECIATION · 折旧速度',
  title = '同样一笔钱，命完全不一样',
  greenLabel = '传统基建',
  greenNote = '20–30 年折旧 · 能抵押 · 能扛周期',
  redLabel = '智算中心',
  redNote = '3–5 年迭代归零 · 残值趋近于零',
  counterTitle = '电闸一合上，账单开始跳',
  tags = ['电费', '运维', '融资利息'],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;

  const headIn = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });

  const gP = interpolate(frame, [b(0) + 6, b(0) + 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rP = interpolate(frame, [b(1) + 2, b(1) + 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const counterStart = b(2);
  const elapsed = Math.max(0, frame - counterStart);
  const money = elapsed * 5.63;

  const tileIn = (i: number) =>
    spring({ frame: Math.max(0, frame - b(3) - i * 7), fps, config: TOKENS.spring.snappy });

  const greenPath = 'M 22 86 C 220 96, 480 118, 890 168';
  const redPath = 'M 22 86 C 96 92, 128 120, 158 300 S 196 428, 890 442';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: TOKENS.colors.bgDeep,
        backgroundImage: [
          'radial-gradient(ellipse 80% 40% at 50% 0%, rgba(6,182,212,0.13), transparent 70%)',
          'radial-gradient(ellipse 70% 40% at 50% 100%, rgba(239,68,68,0.10), transparent 70%)',
          'radial-gradient(rgba(148,163,184,0.12) 1px, transparent 1px)',
        ].join(', '),
        backgroundSize: '100% 100%, 100% 100%, 32px 32px',
        fontFamily: TOKENS.font.sans,
        overflow: 'hidden',
        padding: '96px 84px 520px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.24em',
            color: TOKENS.colors.cyan,
            opacity: headIn,
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            marginTop: 12,
            fontSize: 58,
            fontWeight: 800,
            lineHeight: 1.2,
            color: TOKENS.colors.textPrimary,
            opacity: headIn,
            transform: `translateY(${interpolate(headIn, [0, 1], [12, 0])}px)`,
          }}
        >
          {title}
        </div>
      </div>

      {/* 双折线 */}
      <div style={{ position: 'relative', width: W }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
          <g transform={`scale(1, ${YS})`}>
            {[86, 200, 314, 428].map((y) => (
              <line key={y} x1={16} y1={y} x2={W - 4} y2={y} stroke="rgba(148,163,184,0.12)" strokeWidth={1} />
            ))}
            {[22, 230, 438, 646, 854].map((x) => (
              <line key={x} x1={x} y1={70} x2={x} y2={446} stroke="rgba(148,163,184,0.07)" strokeWidth={1} />
            ))}
            <line
              x1={158}
              y1={70}
              x2={158}
              y2={446}
              stroke="rgba(239,68,68,0.45)"
              strokeWidth={2}
              strokeDasharray="8 8"
              opacity={rP}
            />
            <path
              d={redPath}
              fill="none"
              stroke={TOKENS.colors.alert}
              strokeWidth={7}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - rP}
              style={{ filter: 'drop-shadow(0 0 14px rgba(239,68,68,0.5))' }}
            />
            <path
              d={greenPath}
              fill="none"
              stroke={TOKENS.colors.emerald}
              strokeWidth={7}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - gP}
              style={{ filter: 'drop-shadow(0 0 14px rgba(16,185,129,0.45))' }}
            />
          </g>

          <text x={18} y={710} fill="rgba(148,163,184,0.75)" fontSize={20} fontFamily={TOKENS.font.mono}>
            第 0 年
          </text>
          <text x={W - 112} y={710} fill="rgba(148,163,184,0.75)" fontSize={20} fontFamily={TOKENS.font.mono}>
            第 30 年
          </text>
          <text x={124} y={708} fill="rgba(248,113,113,0.85)" fontSize={19} fontFamily={TOKENS.font.mono}>
            3–5 年
          </text>
        </svg>

        <div
          style={{
            position: 'absolute',
            left: 540,
            top: -4,
            opacity: gP,
            transform: `translateY(${interpolate(gP, [0, 1], [10, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 26, height: 4, borderRadius: 2, background: TOKENS.colors.emerald }} />
            <span style={{ fontSize: 28, fontWeight: 800, color: TOKENS.colors.emerald }}>{greenLabel}</span>
          </div>
          <div style={{ fontSize: 20, color: 'rgba(203,213,225,0.85)', marginTop: 6 }}>{greenNote}</div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 196,
            top: 356,
            opacity: rP,
            transform: `translateY(${interpolate(rP, [0, 1], [10, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 26, height: 4, borderRadius: 2, background: TOKENS.colors.alert }} />
            <span style={{ fontSize: 28, fontWeight: 800, color: TOKENS.colors.alert }}>{redLabel}</span>
          </div>
          <div style={{ fontSize: 20, color: 'rgba(252,165,165,0.9)', marginTop: 6 }}>{redNote}</div>
        </div>
      </div>

      {/* 三笔同时在跑的钱 */}
      <div style={{ display: 'flex', gap: 18 }}>
        {tags.slice(0, 3).map((t, i) => {
          const Icon = TILE_ICONS[i] ?? Zap;
          const s = tileIn(i);
          return (
            <div
              key={t}
              style={{
                flex: 1,
                padding: '18px 20px',
                borderRadius: 16,
                backgroundColor: 'rgba(239,68,68,0.07)',
                border: '1px solid rgba(239,68,68,0.32)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                opacity: s,
                transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
              }}
            >
              <Icon size={30} color={TOKENS.colors.alert} strokeWidth={1.9} />
              <div>
                <div style={{ fontSize: 27, fontWeight: 800, color: '#FECACA' }}>{t}</div>
                <div style={{ fontSize: 16, color: 'rgba(148,163,184,0.9)', marginTop: 3 }}>
                  按秒持续计费
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 负值计费器 */}
      <div
        style={{
          borderRadius: 24,
          border: '1px solid rgba(239,68,68,0.35)',
          background:
            'linear-gradient(180deg, rgba(239,68,68,0.10), rgba(11,17,32,0.86) 55%, rgba(11,17,32,0.9))',
          padding: '28px 36px 30px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: 'rgba(252,165,165,0.95)' }}>{counterTitle}</div>
          <div
            style={{
              fontSize: 17,
              letterSpacing: '0.2em',
              color: 'rgba(148,163,184,0.8)',
              fontFamily: TOKENS.font.mono,
            }}
          >
            BURN RATE / 实时
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, marginTop: 8 }}>
          <div
            style={{
              fontSize: 46,
              fontWeight: 800,
              color: TOKENS.colors.alert,
              lineHeight: 1,
              paddingBottom: 14,
            }}
          >
            -¥
          </div>
          <div
            style={{
              fontFamily: TOKENS.font.mono,
              fontSize: 132,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: '-0.02em',
              color: '#FCA5A5',
              textShadow: '0 0 40px rgba(239,68,68,0.45)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {fmt(money)}
          </div>
          <div
            style={{
              fontSize: 22,
              color: 'rgba(148,163,184,0.9)',
              paddingBottom: 16,
              fontFamily: TOKENS.font.mono,
            }}
          >
            / 秒
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 20,
            color: 'rgba(148,163,184,0.92)',
            opacity: spring({ frame: Math.max(0, frame - b(3) - 12), fps, config: TOKENS.spring.smooth }),
          }}
        >
          <Server size={20} color="rgba(148,163,184,0.9)" />
          折旧周期越短，越怕空转；只有用起来，折旧才摊得薄
        </div>
      </div>
    </div>
  );
};
