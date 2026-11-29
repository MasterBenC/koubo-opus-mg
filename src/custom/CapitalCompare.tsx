import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { StageMode, TOKENS } from '../tokens';

export interface ChainNode {
  title: string;
  sub?: string;
}

export interface CapitalCompareProps {
  mode: StageMode;
  durationInFrames?: number;
  beatFrames?: number[];
  eyebrow?: string;
  headline?: string;
  phase?: 'left' | 'both';
  left?: { tag: string; nodes: ChainNode[] };
  right?: { tag: string; nodes: ChainNode[] };
  crossLabel?: string;
}

const COL_W = 382;

const ChainColumn: React.FC<{
  tag: string;
  nodes: ChainNode[];
  tone: 'good' | 'bad';
  startFrame: number;
  stepFrames: number;
  crossed: number;
}> = ({ tag, nodes, tone, startFrame, stepFrames, crossed }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const good = tone === 'good';
  const main = good ? TOKENS.colors.emerald : '#94A3B8';
  const soft = good ? 'rgba(16,185,129,0.14)' : 'rgba(148,163,184,0.10)';
  const struck = crossed > 0;

  return (
    <div style={{ width: COL_W, display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div
        style={{
          alignSelf: 'flex-start',
          padding: '6px 16px',
          borderRadius: 8,
          fontSize: 19,
          fontWeight: 800,
          letterSpacing: '0.06em',
          color: main,
          backgroundColor: soft,
          border: `1px solid ${main}44`,
          marginBottom: 16,
        }}
      >
        {tag}
      </div>

      {nodes.map((n, i) => {
        const s = spring({
          frame: Math.max(0, frame - startFrame - i * stepFrames),
          fps,
          config: TOKENS.spring.snappy,
        });
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'relative',
                padding: '18px 20px',
                borderRadius: 14,
                backgroundColor: good ? 'rgba(16,185,129,0.07)' : 'rgba(148,163,184,0.06)',
                border: `1px solid ${good ? 'rgba(16,185,129,0.34)' : 'rgba(148,163,184,0.22)'}`,
                opacity: s,
                transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
                filter: struck ? 'grayscale(1) brightness(0.62)' : 'none',
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 800,
                  lineHeight: 1.28,
                  color: good ? TOKENS.colors.textPrimary : '#CBD5E1',
                }}
              >
                {n.title}
              </div>
              {n.sub ? (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 18,
                    lineHeight: 1.35,
                    color: good ? 'rgba(203,213,225,0.82)' : 'rgba(148,163,184,0.86)',
                  }}
                >
                  {n.sub}
                </div>
              ) : null}
            </div>
            {i < nodes.length - 1 ? (
              <div
                style={{
                  height: 44,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: spring({
                    frame: Math.max(0, frame - startFrame - i * stepFrames - 8),
                    fps,
                    config: TOKENS.spring.smooth,
                  }),
                }}
              >
                <div
                  style={{
                    width: 2,
                    height: 26,
                    background: `linear-gradient(180deg, ${main}22, ${main})`,
                  }}
                />
                <div
                  style={{
                    width: 0,
                    height: 0,
                    borderLeft: '7px solid transparent',
                    borderRight: '7px solid transparent',
                    borderTop: `10px solid ${main}`,
                    marginTop: -2,
                  }}
                />
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      {/* 打叉封盘 */}
      {struck ? (
        <div
          style={{
            position: 'absolute',
            inset: '52px 0 0 0',
            pointerEvents: 'none',
            opacity: crossed,
          }}
        >
          <svg width={COL_W} height="100%" viewBox={`0 0 ${COL_W} 560`} preserveAspectRatio="none">
            <line
              x1={40}
              y1={40}
              x2={COL_W - 40}
              y2={520}
              stroke={TOKENS.colors.alert}
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray="900"
              strokeDashoffset={900 * (1 - crossed)}
              opacity={0.85}
            />
            <line
              x1={COL_W - 40}
              y1={40}
              x2={40}
              y2={520}
              stroke={TOKENS.colors.alert}
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray="900"
              strokeDashoffset={900 * (1 - crossed)}
              opacity={0.85}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 6,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                padding: '8px 20px',
                borderRadius: 10,
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#FEE2E2',
                backgroundColor: 'rgba(239,68,68,0.22)',
                border: `1px solid ${TOKENS.colors.alert}aa`,
                transform: `scale(${interpolate(crossed, [0, 1], [0.9, 1])})`,
              }}
            >
              {crossed > 0.3 ? '没人接盘' : ''}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

/**
 * 节点 2：画中画双栏对比卡。
 * 左栏青绿链路（先进卡 → 大模型/真用户 → 正向现金流）；
 * 右栏深灰链路（圈地盖机房 → 中低端卡 → 迭代淘汰），最后整列变暗红打叉。
 */
export const CapitalCompare: React.FC<CapitalCompareProps> = ({
  mode = 'arch_pip',
  beatFrames = [0, 60, 120, 180],
  eyebrow = 'SAME WORD · DIFFERENT GAME',
  headline = '同样是抢算力，抢的压根不是同一种东西',
  phase = 'both',
  left = { tag: '头部互联网大厂', nodes: [] },
  right = { tag: '地方平台公司', nodes: [] },
  crossLabel = '没人接盘',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const b = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;

  const headIn = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });
  // phase=left：只展左栏；phase=both：右栏在第二拍展开，最后一拍打叉
  const rightStart = phase === 'both' ? b(1) : 999999;
  const cross = phase === 'both'
    ? interpolate(frame, [b(3), b(3) + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;

  return (
    <SafeStage mode={mode}>
      <div style={{ width: stageW, height: stageH, display: 'flex', alignItems: 'center' }}>
        <GlassPanel width={stageW} height={stageH - 36} padding="38px 40px">
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: TOKENS.colors.cyan,
              opacity: headIn,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              marginTop: 10,
              fontSize: 38,
              fontWeight: 800,
              lineHeight: 1.28,
              color: TOKENS.colors.textPrimary,
              opacity: headIn,
              transform: `translateY(${interpolate(headIn, [0, 1], [10, 0])}px)`,
            }}
          >
            {headline}
          </div>
          <div
            style={{
              marginTop: 26,
              display: 'flex',
              gap: 24,
              flex: 1,
              alignItems: 'flex-start',
            }}
          >
            <ChainColumn
              tag={left.tag}
              nodes={left.nodes}
              tone="good"
              startFrame={b(0) + 4}
              stepFrames={10}
              crossed={0}
            />
            {phase === 'both' ? (
              <ChainColumn
                tag={right.tag}
                nodes={right.nodes}
                tone="bad"
                startFrame={rightStart}
                stepFrames={9}
                crossed={cross}
              />
            ) : (
              <div style={{ width: COL_W }} />
            )}
          </div>
        </GlassPanel>
      </div>
    </SafeStage>
  );
};
