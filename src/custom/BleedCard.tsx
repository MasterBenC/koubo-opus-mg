import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { StageMode, TOKENS } from '../tokens';

export interface BleedCardProps {
  mode: StageMode;
  durationInFrames?: number;
  beatFrames?: number[];
  eyebrow?: string;
  headline?: string;
  leftTitle?: string;
  leftWord?: string;
  leftNote?: string;
  rightTitle?: string;
  rightWord?: string;
  rightNote?: string;
  stamp?: string;
}

const fmt = (v: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 节点 4 收尾：呆账 vs 按秒吞金兽，一左一右把「沉没成本」钉死。 */
export const BleedCard: React.FC<BleedCardProps> = ({
  mode = 'arch_pip',
  beatFrames = [0, 60, 120],
  eyebrow = 'SUNK COST · 沉没成本',
  headline = '都是空着，一个还能抵押，一个每秒都在烧钱',
  leftTitle = '空置的厂房',
  leftWord = '呆账',
  leftNote = '钢筋水泥还立着 · 能抵押 · 能扛周期',
  rightTitle = '空转的智算中心',
  rightWord = '吞金兽',
  rightNote = '按秒计费 · 停不下来 · 越等越亏',
  stamp = '按秒烧钱',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const b = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;

  const inP = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });
  const leftIn = spring({ frame: Math.max(0, frame - b(0) - 2), fps, config: TOKENS.spring.smooth });
  const rightIn = spring({ frame: Math.max(0, frame - b(1)), fps, config: TOKENS.spring.snappy });
  const stampIn = spring({ frame: Math.max(0, frame - b(2)), fps, config: TOKENS.spring.snappy });

  const elapsed = Math.max(0, frame - b(1));
  const money = elapsed * 63.8;

  const panel = (
    title: string,
    word: string,
    note: string,
    tone: 'muted' | 'alert',
    appear: number,
    extra?: React.ReactNode
  ) => {
    const isAlert = tone === 'alert';
    const main = isAlert ? TOKENS.colors.alert : '#94A3B8';
    return (
      <div
        style={{
          flex: 1,
          position: 'relative',
          borderRadius: 20,
          padding: '28px 26px',
          backgroundColor: isAlert ? 'rgba(239,68,68,0.07)' : 'rgba(148,163,184,0.05)',
          border: `1px solid ${isAlert ? 'rgba(239,68,68,0.34)' : 'rgba(148,163,184,0.22)'}`,
          opacity: appear,
          transform: `translateY(${interpolate(appear, [0, 1], [20, 0])}px)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: 24, fontWeight: 700, color: 'rgba(203,213,225,0.92)' }}>{title}</div>
        <div
          style={{
            marginTop: 14,
            fontSize: 58,
            fontWeight: 900,
            letterSpacing: '0.02em',
            color: main,
            textShadow: isAlert ? '0 0 36px rgba(239,68,68,0.45)' : 'none',
          }}
        >
          {word}
        </div>
        <div
          style={{
            marginTop: 10,
            fontSize: 18,
            lineHeight: 1.5,
            color: isAlert ? 'rgba(252,165,165,0.9)' : 'rgba(148,163,184,0.9)',
          }}
        >
          {note}
        </div>
        {extra}
      </div>
    );
  };

  return (
    <SafeStage mode={mode}>
      <div style={{ width: stageW, height: stageH, display: 'flex', alignItems: 'center' }}>
        <GlassPanel width={stageW} height={stageH - 36} padding="38px 40px">
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: TOKENS.colors.alert,
              opacity: inP,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              marginTop: 10,
              fontSize: 34,
              fontWeight: 800,
              lineHeight: 1.32,
              color: TOKENS.colors.textPrimary,
              opacity: inP,
            }}
          >
            {headline}
          </div>

          <div style={{ display: 'flex', gap: 18, marginTop: 26, flex: 1, alignItems: 'stretch' }}>
            {panel(leftTitle, leftWord, leftNote, 'muted', leftIn)}
            {panel(
              rightTitle,
              rightWord,
              rightNote,
              'alert',
              rightIn,
              <div style={{ marginTop: 'auto', paddingTop: 18 }}>
                <div
                  style={{
                    fontFamily: TOKENS.font.mono,
                    fontSize: 44,
                    fontWeight: 700,
                    color: '#FCA5A5',
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '-0.02em',
                  }}
                >
                  -¥{fmt(money)}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 16,
                    color: 'rgba(148,163,184,0.85)',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>电费 + 运维 + 利息</span>
                  <span style={{ fontFamily: TOKENS.font.mono }}>LIVE</span>
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              position: 'absolute',
              right: 54,
              bottom: 54,
              padding: '10px 22px',
              borderRadius: 8,
              border: `4px solid ${TOKENS.colors.alert}`,
              color: TOKENS.colors.alert,
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: '0.1em',
              backgroundColor: 'rgba(11,17,32,0.75)',
              transform: `rotate(-8deg) scale(${interpolate(stampIn, [0, 0.6, 1], [1.6, 0.95, 1])})`,
              opacity: stampIn,
            }}
          >
            {stamp}
          </div>
        </GlassPanel>
      </div>
    </SafeStage>
  );
};
