import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { AccentKey, StageMode, TOKENS } from '../tokens';

export interface ArchNode {
  id: string;
  col: number;
  row: number;
  colSpan?: number;
  badge?: string;
  title: string;
  sub?: string;
  accent?: AccentKey;
  step: number;
}

export interface ArchEdge {
  from: string;
  to: string;
  label?: string;
  step: number;
  accent?: AccentKey;
}

export interface ArchFlowProps {
  mode: StageMode;
  durationInFrames?: number;
  eyebrow?: string;
  headline: string;
  cols: number;
  rows: number;
  stepIntervalFrames?: number;
  nodes: ArchNode[];
  edges: ArchEdge[];
}

function approxCubicLength(
  x0: number, y0: number, cx1: number, cy1: number,
  cx2: number, cy2: number, x1: number, y1: number
): number {
  let len = 0;
  let px = x0;
  let py = y0;
  const N = 16;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const mt = 1 - t;
    const x = mt * mt * mt * x0 + 3 * mt * mt * t * cx1 + 3 * mt * t * t * cx2 + t * t * t * x1;
    const y = mt * mt * mt * y0 + 3 * mt * mt * t * cy1 + 3 * mt * t * t * cy2 + t * t * t * y1;
    len += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return Math.max(len, 1);
}

export const ArchFlow: React.FC<ArchFlowProps> = ({
  mode = 'arch_pip',
  eyebrow = 'SYSTEM ARCHITECTURE',
  headline,
  cols,
  rows,
  stepIntervalFrames,
  nodes,
  edges,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;

  const maxStep = Math.max(
    1,
    ...nodes.map((n) => n.step),
    ...edges.map((e) => e.step)
  );
  const interval =
    stepIntervalFrames ??
    Math.max(12, Math.floor((durationInFrames - 34) / (maxStep + 1)));

  const activeStep = Math.min(maxStep, Math.floor(Math.max(0, frame - 8) / interval));

  const padX = 42;
  const headerH = 128;
  const padBottom = 38;
  const gapX = 40;
  const gapY = rows >= 4 ? 38 : 54;

  const gridW = stageW - padX * 2;
  const gridH = stageH - headerH - padBottom;
  const cellW = (gridW - gapX * (cols - 1)) / cols;
  const cellH = (gridH - gapY * (rows - 1)) / rows;

  const nodeRects: Record<string, { x: number; y: number; w: number; h: number }> = {};
  for (const n of nodes) {
    const span = n.colSpan || 1;
    const w = cellW * span + gapX * (span - 1);
    const h = Math.min(cellH, 162);
    const x = padX + n.col * (cellW + gapX);
    const y = headerH + n.row * (cellH + gapY) + (cellH - h) / 2;
    nodeRects[n.id] = { x, y, w, h };
  }

  return (
    <SafeStage mode={mode}>
      <GlassPanel width={stageW} height={stageH} padding="0">
        <div style={{ padding: '30px 42px 0 42px', zIndex: 2 }}>
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: TOKENS.colors.cyan,
              textTransform: 'uppercase',
              marginBottom: 8,
              opacity: interpolate(frame, [0, 10], [0, 0.92], { extrapolateRight: 'clamp' }),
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
              lineHeight: 1.2,
              opacity: interpolate(frame, [2, 14], [0, 1], { extrapolateRight: 'clamp' }),
            }}
          >
            {headline}
          </div>
        </div>

        <svg
          width={stageW}
          height={stageH}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <defs>
            <filter id="arch-neon-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {edges.map((edge, idx) => {
            const a = nodeRects[edge.from];
            const b = nodeRects[edge.to];
            if (!a || !b) return null;

            const startF = 8 + edge.step * interval + 5;
            const progress = interpolate(frame, [startF, startF + 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            if (progress <= 0) return null;

            const ac = TOKENS.accents[edge.accent || 'cyan'];
            const sameRow = Math.abs(a.y - b.y) < 20;

            let x0: number, y0: number, x1: number, y1: number;
            let cx1: number, cy1: number, cx2: number, cy2: number;

            if (sameRow) {
              const goingRight = b.x > a.x;
              x0 = goingRight ? a.x + a.w : a.x;
              y0 = a.y + a.h / 2;
              x1 = goingRight ? b.x : b.x + b.w;
              y1 = b.y + b.h / 2;
              const dx = (x1 - x0) * 0.5;
              cx1 = x0 + dx; cy1 = y0;
              cx2 = x1 - dx; cy2 = y1;
            } else {
              const goingDown = b.y > a.y;
              x0 = a.x + a.w / 2;
              y0 = goingDown ? a.y + a.h : a.y;
              x1 = b.x + b.w / 2;
              y1 = goingDown ? b.y : b.y + b.h;
              const dy = (y1 - y0) * 0.55;
              cx1 = x0; cy1 = y0 + dy;
              cx2 = x1; cy2 = y1 - dy;
            }

            const d = `M ${x0} ${y0} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x1} ${y1}`;
            const len = approxCubicLength(x0, y0, cx1, cy1, cx2, cy2, x1, y1);
            const pulseOffset = -((frame - startF) * 5.5) % (len + 40);
            const midX = (x0 + x1) / 2;
            const midY = (y0 + y1) / 2;

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={ac.main}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - progress)}
                  opacity={0.68}
                />
                {progress >= 0.98 && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeDasharray={`22 ${len + 22}`}
                    strokeDashoffset={pulseOffset}
                    filter="url(#arch-neon-glow)"
                    opacity={0.95}
                  />
                )}
                {progress >= 0.95 && (
                  <circle cx={x1} cy={y1} r={4.5} fill={ac.main} filter="url(#arch-neon-glow)" />
                )}
                {edge.label && progress > 0.5 && (
                  <g opacity={interpolate(progress, [0.5, 1], [0, 1])}>
                    <rect
                      x={midX - (edge.label.length * 10 + 22) / 2}
                      y={midY - 14}
                      width={edge.label.length * 10 + 22}
                      height={28}
                      rx={14}
                      fill="#0B1324"
                      stroke={ac.border}
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 5}
                      textAnchor="middle"
                      fill={ac.main}
                      fontSize={16}
                      fontWeight={600}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {nodes.map((node) => {
          const rect = nodeRects[node.id];
          const startF = 8 + node.step * interval;
          if (frame < startF) return null;

          const sp = spring({
            frame: frame - startF,
            fps,
            config: TOKENS.spring.smooth,
          });
          const ac = TOKENS.accents[node.accent || 'cyan'];
          const isCurrentFocus = node.step === activeStep;
          const blurPx = interpolate(sp, [0, 1], [10, 0]);
          const ty = interpolate(sp, [0, 1], [22, 0]);
          const sc = interpolate(sp, [0, 1], [0.94, 1]);

          return (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                left: rect.x,
                top: rect.y,
                width: rect.w,
                height: rect.h,
                boxSizing: 'border-box',
                padding: '16px 22px',
                borderRadius: 18,
                background: isCurrentFocus ? TOKENS.colors.bgSurfaceActive : TOKENS.colors.bgSurface,
                border: `1px solid ${isCurrentFocus ? ac.border : TOKENS.colors.borderMuted}`,
                boxShadow: isCurrentFocus
                  ? `0 0 32px ${ac.glow}, inset 0 1px 0 rgba(255,255,255,0.14)`
                  : '0 8px 24px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                opacity: sp,
                transform: `translateY(${ty}px) scale(${sc})`,
                filter: blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
              }}
            >
              {node.badge && (
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    color: ac.main,
                    marginBottom: 6,
                  }}
                >
                  {node.badge}
                </div>
              )}
              <div
                style={{
                  fontSize: 25,
                  fontWeight: 700,
                  color: TOKENS.colors.textPrimary,
                  lineHeight: 1.25,
                }}
              >
                {node.title}
              </div>
              {node.sub && (
                <div
                  style={{
                    fontSize: 18,
                    color: TOKENS.colors.textMuted,
                    marginTop: 6,
                    lineHeight: 1.35,
                  }}
                >
                  {node.sub}
                </div>
              )}
            </div>
          );
        })}
      </GlassPanel>
    </SafeStage>
  );
};
