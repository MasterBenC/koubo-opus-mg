import React from 'react';
import { interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Banknote, Boxes, Landmark, Server, ShieldAlert, Zap } from 'lucide-react';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { StageMode, TOKENS } from '../tokens';

export interface PolicyShiftProps {
  mode: StageMode;
  durationInFrames?: number;
  beatFrames?: number[];
  state?: 'tighten' | 'switch' | 'network';
  eyebrow?: string;
  headline?: string;
  stampText?: string;
  toggleLeft?: string;
  toggleRight?: string;
  services?: string[];
  networkTitle?: string;
  networkSub?: string;
  footer?: string;
}

const Head: React.FC<{ eyebrow: string; headline: string; inP: number }> = ({ eyebrow, headline, inP }) => (
  <>
    <div
      style={{
        fontSize: 15,
        fontWeight: 700,
        letterSpacing: '0.22em',
        color: TOKENS.colors.cyan,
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
        lineHeight: 1.3,
        color: TOKENS.colors.textPrimary,
        opacity: inP,
        transform: `translateY(${interpolate(inP, [0, 1], [8, 0])}px)`,
      }}
    >
      {headline}
    </div>
  </>
);

/** 节点 5：画中画状态切换卡（收紧 → 转向 → 联网），同一张卡三次丝滑变形。 */
export const PolicyShift: React.FC<PolicyShiftProps> = ({
  mode = 'arch_pip',
  beatFrames = [0, 60, 120],
  state = 'tighten',
  eyebrow = 'POLICY SHIFT · 政策风向',
  headline = '往后的算力项目，规矩变了',
  stampText = '审批收紧',
  toggleLeft = '举债买卡',
  toggleRight = '买服务',
  services = ['算力服务', '算力银行', '算力超市'],
  networkTitle = '全国一体化算力网',
  networkSub = '算电协同 · 跨区域调度',
  footer,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const b = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;

  const inP = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });
  const beat1 = spring({ frame: Math.max(0, frame - b(1)), fps, config: TOKENS.spring.snappy });

  return (
    <SafeStage mode={mode}>
      <div style={{ width: stageW, height: stageH, display: 'flex', alignItems: 'center' }}>
        <GlassPanel width={stageW} height={stageH - 36} padding="38px 40px">
          <Head eyebrow={eyebrow} headline={headline} inP={inP} />

          {/* ---------------- 收紧 ---------------- */}
          {state === 'tighten' ? (
            <div style={{ position: 'relative', flex: 1, marginTop: 26 }}>
              <div
                style={{
                  borderRadius: 18,
                  padding: '24px 26px',
                  backgroundColor: 'rgba(15,23,42,0.72)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  opacity: inP,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 10,
                      backgroundColor: 'rgba(239,68,68,0.14)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Server size={26} color={TOKENS.colors.alert} strokeWidth={1.8} />
                  </div>
                  <div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: TOKENS.colors.textPrimary }}>
                      非枢纽节点 · 某地智算中心
                    </div>
                    <div style={{ fontSize: 18, color: 'rgba(148,163,184,0.9)', marginTop: 4 }}>
                      规划 3000 架机柜 · 地方平台举债建设
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[
                    ['审批口径', '非枢纽节点从严'],
                    ['融资方式', '讲故事 · 套融资'],
                    ['结局', '基本没戏'],
                  ].map(([k, v], i) => (
                    <div
                      key={k}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        borderRadius: 10,
                        backgroundColor: 'rgba(2,6,23,0.5)',
                        borderLeft: `3px solid ${i === 2 ? TOKENS.colors.alert : 'rgba(148,163,184,0.4)'}`,
                        opacity: spring({
                          frame: Math.max(0, frame - b(0) - 6 - i * 5),
                          fps,
                          config: TOKENS.spring.smooth,
                        }),
                      }}
                    >
                      <span style={{ fontSize: 20, color: 'rgba(148,163,184,0.9)' }}>{k}</span>
                      <span
                        style={{
                          fontSize: 22,
                          fontWeight: 700,
                          color: i === 2 ? '#FCA5A5' : TOKENS.colors.textSecondary,
                        }}
                      >
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 印章 */}
              <div
                style={{
                  position: 'absolute',
                  right: -6,
                  top: -104,
                  opacity: interpolate(beat1, [0, 0.2], [0, 1]),
                  transform: `rotate(-13deg) scale(${interpolate(beat1, [0, 0.6, 1], [1.9, 0.94, 1])})`,
                }}
              >
                <div
                  style={{
                    padding: '8px 18px',
                    border: `4px solid ${TOKENS.colors.alert}`,
                    borderRadius: 8,
                    color: TOKENS.colors.alert,
                    fontSize: 34,
                    fontWeight: 900,
                    letterSpacing: '0.1em',
                    backgroundColor: 'rgba(11,17,32,0.9)',
                    boxShadow: '0 0 34px rgba(239,68,68,0.35)',
                  }}
                >
                  {stampText}
                </div>
              </div>
            </div>
          ) : null}

          {/* ---------------- 转向 ---------------- */}
          {state === 'switch' ? (
            <div style={{ flex: 1, marginTop: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div
                style={{
                  position: 'relative',
                  height: 118,
                  borderRadius: 999,
                  backgroundColor: 'rgba(2,6,23,0.65)',
                  border: '1px solid rgba(148,163,184,0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 34px',
                  boxSizing: 'border-box',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 26,
                    fontWeight: 800,
                    color: interpolateColors(beat1, [0, 1], [TOKENS.colors.alert, '#64748B']),
                  }}
                >
                  <Banknote size={26} color={beat1 > 0.5 ? '#64748B' : TOKENS.colors.alert} />
                  {toggleLeft}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 26,
                    fontWeight: 800,
                    color: interpolateColors(beat1, [0, 1], ['#64748B', TOKENS.colors.cyan]),
                  }}
                >
                  {toggleRight}
                  <Landmark size={26} color={beat1 > 0.5 ? TOKENS.colors.cyan : '#64748B'} />
                </div>

                {/* 滑块 */}
                <div
                  style={{
                    position: 'absolute',
                    top: 11,
                    left: interpolate(beat1, [0, 1], [11, 246]),
                    width: 96,
                    height: 96,
                    borderRadius: 48,
                    background: `linear-gradient(160deg, ${beat1 > 0.5 ? TOKENS.colors.cyan : TOKENS.colors.alert}, ${beat1 > 0.5 ? '#0891B2' : '#B91C1C'})`,
                    boxShadow: `0 0 30px ${beat1 > 0.5 ? 'rgba(6,182,212,0.55)' : 'rgba(239,68,68,0.5)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {beat1 > 0.5 ? (
                    <Zap size={40} color="#042F2E" strokeWidth={2.4} />
                  ) : (
                    <ShieldAlert size={38} color="#450A0A" strokeWidth={2.2} />
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 14, marginTop: 30 }}>
                {services.slice(0, 3).map((s, i) => {
                  const p = spring({
                    frame: Math.max(0, frame - b(1) - 6 - i * 6),
                    fps,
                    config: TOKENS.spring.snappy,
                  });
                  return (
                    <div
                      key={s}
                      style={{
                        flex: 1,
                        padding: '20px 10px',
                        borderRadius: 14,
                        textAlign: 'center',
                        fontSize: 25,
                        fontWeight: 800,
                        color: TOKENS.colors.cyan,
                        backgroundColor: 'rgba(6,182,212,0.10)',
                        border: '1px solid rgba(6,182,212,0.38)',
                        opacity: p,
                        transform: `translateY(${interpolate(p, [0, 1], [16, 0])}px)`,
                      }}
                    >
                      {s}
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  {
                    tag: '旧账',
                    label: '一次性掏出 CAPEX，折旧和利息自己扛',
                    color: TOKENS.colors.alert,
                    bg: 'rgba(239,68,68,0.09)',
                  },
                  {
                    tag: '新账',
                    label: '用多少付多少，重资产风险留在市场',
                    color: TOKENS.colors.cyan,
                    bg: 'rgba(6,182,212,0.09)',
                  },
                  {
                    tag: '结果',
                    label: '政府只为真正用得上的算力买单',
                    color: TOKENS.colors.emerald,
                    bg: 'rgba(16,185,129,0.09)',
                  },
                ].map((r, i) => {
                  const p = spring({
                    frame: Math.max(0, frame - b(1) - 22 - i * 7),
                    fps,
                    config: TOKENS.spring.smooth,
                  });
                  return (
                    <div
                      key={r.tag}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                        padding: '18px 20px',
                        borderRadius: 14,
                        backgroundColor: r.bg,
                        border: `1px solid ${r.color}44`,
                        opacity: p,
                        transform: `translateX(${interpolate(p, [0, 1], [-14, 0])}px)`,
                      }}
                    >
                      <div style={{ fontSize: 18, fontWeight: 800, color: r.color, letterSpacing: '0.1em' }}>
                        {r.tag}
                      </div>
                      <div style={{ fontSize: 23, fontWeight: 600, color: '#E2E8F0' }}>{r.label}</div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 22,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  fontSize: 22,
                  color: 'rgba(203,213,225,0.9)',
                  opacity: spring({ frame: Math.max(0, frame - b(2) - 8), fps, config: TOKENS.spring.smooth }),
                }}
              >
                <Boxes size={22} color={TOKENS.colors.emerald} />
                重资产风险甩回市场 · 只为用得上的算力买单
              </div>
            </div>
          ) : null}

          {/* ---------------- 联网 ---------------- */}
          {state === 'network' ? (
            <div style={{ position: 'relative', flex: 1, marginTop: 24 }}>
              <svg width={812} height={470} viewBox="0 0 812 470" style={{ position: 'absolute', left: 0, top: 0 }}>
                {[
                  { d: 'M 300 236 C 420 236, 470 180, 560 180', delay: 0 },
                  { d: 'M 300 236 C 430 236, 470 300, 566 300', delay: 6 },
                  { d: 'M 560 180 C 620 180, 630 120, 690 100', delay: 12 },
                  { d: 'M 566 300 C 630 300, 640 360, 700 382', delay: 16 },
                ].map((l, i) => {
                  const p = interpolate(frame, [b(1) + l.delay, b(1) + l.delay + 20], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                  return (
                    <path
                      key={i}
                      d={l.d}
                      fill="none"
                      stroke={i < 2 ? TOKENS.colors.cyan : TOKENS.colors.emerald}
                      strokeWidth={4}
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - p}
                      style={{ filter: 'drop-shadow(0 0 8px rgba(6,182,212,0.5))' }}
                    />
                  );
                })}
              </svg>

              {/* 左侧孤立机柜 */}
              <div
                style={{
                  position: 'absolute',
                  left: 8,
                  top: 150,
                  width: 292,
                  padding: '22px 20px',
                  borderRadius: 16,
                  backgroundColor: 'rgba(15,23,42,0.8)',
                  border: '1px solid rgba(148,163,184,0.28)',
                  opacity: inP,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Server size={24} color="#94A3B8" />
                  <div style={{ fontSize: 26, fontWeight: 800, color: TOKENS.colors.textSecondary }}>
                    孤立机柜
                  </div>
                </div>
                <div style={{ fontSize: 18, color: 'rgba(148,163,184,0.85)', marginTop: 8, lineHeight: 1.5 }}>
                  只服务本地 · 闲置率过半
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 14 }}>
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <div
                      key={k}
                      style={{
                        flex: 1,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: k < 3 ? 'rgba(6,182,212,0.7)' : 'rgba(100,116,139,0.35)',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* 中心枢纽 */}
              <div
                style={{
                  position: 'absolute',
                  left: 336,
                  top: 96,
                  width: 224,
                  height: 224,
                  borderRadius: 112,
                  border: `2px solid ${TOKENS.colors.cyan}`,
                  background: 'radial-gradient(circle, rgba(6,182,212,0.22), rgba(11,17,32,0.9) 70%)',
                  boxShadow: '0 0 50px rgba(6,182,212,0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  opacity: spring({ frame: Math.max(0, frame - b(1)), fps, config: TOKENS.spring.smooth }),
                  transform: `scale(${interpolate(beat1, [0, 1], [0.9, 1])})`,
                }}
              >
                <div style={{ fontSize: 22, fontWeight: 800, color: TOKENS.colors.cyan, lineHeight: 1.3 }}>
                  全国一体化
                  <br />
                  算力网
                </div>
                <div style={{ fontSize: 14, color: 'rgba(148,163,184,0.9)', marginTop: 6 }}>NATIONAL GRID</div>
              </div>

              {/* 周边节点 */}
              {[
                { label: '东部需求', left: 596, top: 62, color: TOKENS.colors.cyan },
                { label: '西部绿电', left: 592, top: 344, color: TOKENS.colors.emerald },
              ].map((n) => (
                <div
                  key={n.label}
                  style={{
                    position: 'absolute',
                    left: n.left,
                    top: n.top,
                    padding: '10px 16px',
                    borderRadius: 10,
                    fontSize: 20,
                    fontWeight: 700,
                    color: n.color,
                    backgroundColor: 'rgba(11,17,32,0.9)',
                    border: `1px solid ${n.color}66`,
                    opacity: spring({ frame: Math.max(0, frame - b(1) - 14), fps, config: TOKENS.spring.smooth }),
                  }}
                >
                  {n.label}
                </div>
              ))}

              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 6,
                  fontSize: 23,
                  fontWeight: 700,
                  color: TOKENS.colors.emerald,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  opacity: spring({ frame: Math.max(0, frame - b(2)), fps, config: TOKENS.spring.smooth }),
                }}
              >
                {networkSub}
              </div>
            </div>
          ) : null}

          {footer ? (
            <div style={{ marginTop: 10, fontSize: 19, color: 'rgba(148,163,184,0.85)' }}>{footer}</div>
          ) : null}
        </GlassPanel>
      </div>
    </SafeStage>
  );
};
