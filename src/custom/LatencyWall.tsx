import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Activity, Car, Factory, Landmark, Stethoscope } from 'lucide-react';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { StageMode, TOKENS } from '../tokens';

export interface LatencyWallProps {
  mode: StageMode;
  durationInFrames?: number;
  beatFrames?: number[];
  eyebrow?: string;
  headline?: string;
  items?: { label: string; icon?: string }[];
  wallLabel?: string;
  wallSub?: string;
  idleLabel?: string;
}

const ICONS: Record<string, React.ComponentType<any>> = {
  trade: Landmark,
  factory: Factory,
  car: Car,
  medical: Stethoscope,
  activity: Activity,
};

const ROW_H = 96;
const ROW_GAP = 18;
const LEFT_X = 0;
const ROW_W = 306;
const WALL_X = 520;
const CAB_X = 626;

/**
 * 节点 3：透明底悬浮元素。
 * 4 个青色业务图标向右发射脉冲线，撞上「物理距离 / 时延墙」被弹回；
 * 说「吃灰」时机柜指示灯熄灭变灰。
 */
export const LatencyWall: React.FC<LatencyWallProps> = ({
  mode = 'arch_pip',
  beatFrames = [0, 60, 120, 180],
  eyebrow = 'PHYSICS DOES NOT NEGOTIATE',
  headline = '业务要贴着用户跑，机房却建在几百公里外',
  items = [
    { label: '金融交易', icon: 'trade' },
    { label: '智能制造', icon: 'factory' },
    { label: '车联网', icon: 'car' },
    { label: '医疗诊断', icon: 'medical' },
  ],
  wallLabel = '物理距离',
  wallSub = '时延墙',
  idleLabel = '只能吃灰',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const b = (i: number) => beatFrames[Math.min(i, beatFrames.length - 1)] ?? 0;

  const headIn = spring({ frame: Math.max(0, frame - 2), fps, config: TOKENS.spring.smooth });
  const fireStart = b(1) + Math.max(14, Math.round((b(2) - b(1)) * 0.12));
  const idle = interpolate(frame, [b(3) + 4, b(3) + 18], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wallIn = spring({ frame: Math.max(0, frame - b(1)), fps, config: TOKENS.spring.smooth });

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
              fontSize: 36,
              fontWeight: 800,
              lineHeight: 1.28,
              color: TOKENS.colors.textPrimary,
              opacity: headIn,
            }}
          >
            {headline}
          </div>

          <div style={{ position: 'relative', flex: 1, marginTop: 52 }}>
            {/* 业务行 */}
            {items.slice(0, 4).map((it, i) => {
              const Icon = ICONS[it.icon ?? 'activity'] ?? Activity;
              const s = spring({
                frame: Math.max(0, frame - b(0) - i * 5),
                fps,
                config: TOKENS.spring.snappy,
              });
              const top = i * (ROW_H + ROW_GAP);
              // 脉冲：右行 → 墙（0..0.55），反弹回程（0.55..1）
              const cycle = 96;
              const local = Math.max(0, frame - fireStart - i * 7);
              const p = (local % cycle) / cycle;
              const travel = p < 0.55 ? p / 0.55 : 1 - (p - 0.55) / 0.45;
              const outbound = p < 0.55;
              const px = LEFT_X + ROW_W + 8 + travel * (WALL_X - ROW_W - 16);
              const hitFlash = p > 0.5 && p < 0.62 ? 1 - Math.abs(p - 0.56) / 0.06 : 0;
              return (
                <React.Fragment key={i}>
                  <div
                    style={{
                      position: 'absolute',
                      left: LEFT_X,
                      top,
                      width: ROW_W,
                      height: ROW_H,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 16,
                      padding: '0 20px',
                      boxSizing: 'border-box',
                      borderRadius: 14,
                      backgroundColor: 'rgba(6,182,212,0.07)',
                      border: `1px solid rgba(6,182,212,0.28)`,
                      opacity: s,
                      transform: `translateX(${interpolate(s, [0, 1], [-20, 0])}px)`,
                    }}
                  >
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'rgba(6,182,212,0.16)',
                      }}
                    >
                      <Icon size={26} color={TOKENS.colors.cyan} strokeWidth={1.9} />
                    </div>
                    <div style={{ fontSize: 27, fontWeight: 700, color: TOKENS.colors.textPrimary }}>
                      {it.label}
                    </div>
                    <div
                      style={{
                        marginLeft: 'auto',
                        fontSize: 15,
                        fontFamily: TOKENS.font.mono,
                        color: TOKENS.colors.cyan,
                        opacity: 0.8,
                      }}
                    >
                      ≤10ms
                    </div>
                  </div>

                  {/* 去程脉冲 */}
                  <div
                    style={{
                      position: 'absolute',
                      top: top + ROW_H / 2 - 1,
                      left: LEFT_X + ROW_W + 8,
                      width: WALL_X - ROW_W - 16,
                      height: 2,
                      background: `linear-gradient(90deg, rgba(6,182,212,0.05), rgba(6,182,212,0.45))`,
                      opacity: local > 0 ? 0.9 : 0,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: top + ROW_H / 2 - 3,
                      left: px - (outbound ? 0 : 34),
                      width: 46,
                      height: 6,
                      borderRadius: 3,
                      background: outbound
                        ? 'linear-gradient(90deg, rgba(6,182,212,0), #67E8F9)'
                        : 'linear-gradient(90deg, rgba(239,68,68,0), rgba(248,113,113,0.9))',
                      boxShadow: outbound
                        ? '0 0 12px rgba(6,182,212,0.7)'
                        : '0 0 12px rgba(239,68,68,0.6)',
                      opacity: local > 0 ? (outbound ? 1 : 0.75 * (1 - (p - 0.55) / 0.45)) : 0,
                    }}
                  />
                  {/* 撞击点闪光 */}
                  <div
                    style={{
                      position: 'absolute',
                      top: top + ROW_H / 2 - 16,
                      left: WALL_X - 16,
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      border: `2px solid rgba(239,68,68,${hitFlash})`,
                      boxShadow: `0 0 18px rgba(239,68,68,${hitFlash * 0.8})`,
                      opacity: hitFlash,
                    }}
                  />
                </React.Fragment>
              );
            })}

            {/* 时延墙 */}
            <div
              style={{
                position: 'absolute',
                left: WALL_X,
                top: -6,
                width: 2,
                height: 4 * (ROW_H + ROW_GAP) - ROW_GAP + 12,
                background:
                  'linear-gradient(180deg, rgba(239,68,68,0.1), rgba(239,68,68,0.85), rgba(239,68,68,0.1))',
                boxShadow: '0 0 24px rgba(239,68,68,0.35)',
                opacity: wallIn,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: WALL_X - 62,
                top: -54,
                width: 126,
                textAlign: 'center',
                opacity: wallIn,
              }}
            >
              <div style={{ fontSize: 17, color: 'rgba(248,113,113,0.95)', fontWeight: 700 }}>
                {wallLabel}
              </div>
              <div
                style={{
                  fontSize: 15,
                  color: 'rgba(148,163,184,0.9)',
                  letterSpacing: '0.18em',
                  marginTop: 2,
                }}
              >
                {wallSub}
              </div>
            </div>

            {/* 机柜 */}
            <div
              style={{
                position: 'absolute',
                left: CAB_X,
                top: 30,
                width: 196,
                height: 4 * (ROW_H + ROW_GAP) - ROW_GAP - 20,
                borderRadius: 16,
                backgroundColor: 'rgba(15,23,42,0.92)',
                border: `1px solid ${idle < 0.5 ? 'rgba(148,163,184,0.35)' : 'rgba(6,182,212,0.32)'}`,
                opacity: spring({ frame: Math.max(0, frame - b(2)), fps, config: TOKENS.spring.smooth }),
                padding: '18px 16px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                filter: idle > 0.5 ? 'grayscale(1) brightness(0.7)' : 'none',
                transition: 'none',
              }}
            >
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  color: '#94A3B8',
                }}
              >
                IDC · 机房
              </div>
              {[0, 1, 2, 3].map((k) => (
                <div
                  key={k}
                  style={{
                    flex: 1,
                    borderRadius: 8,
                    backgroundColor: 'rgba(30,41,59,0.9)',
                    border: '1px solid rgba(148,163,184,0.16)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 12px',
                    gap: 8,
                  }}
                >
                  {[0, 1, 2].map((li) => (
                    <div
                      key={li}
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor:
                          idle > 0.5
                            ? 'rgba(100,116,139,0.7)'
                            : li === 0
                              ? TOKENS.colors.emerald
                              : 'rgba(6,182,212,0.85)',
                        boxShadow:
                          idle > 0.5
                            ? 'none'
                            : `0 0 10px ${li === 0 ? 'rgba(16,185,129,0.8)' : 'rgba(6,182,212,0.7)'}`,
                      }}
                    />
                  ))}
                  <div
                    style={{
                      marginLeft: 'auto',
                      width: 46,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: 'rgba(148,163,184,0.25)',
                    }}
                  />
                </div>
              ))}
            </div>

            {/* 吃灰标签 */}
            <div
              style={{
                position: 'absolute',
                left: CAB_X + 6,
                top: 4 * (ROW_H + ROW_GAP) - 4,
                width: 184,
                textAlign: 'center',
                opacity: idle > 0.4 ? interpolate(idle, [0.4, 1], [0, 1]) : 0,
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  padding: '8px 18px',
                  borderRadius: 10,
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#CBD5E1',
                  backgroundColor: 'rgba(100,116,139,0.22)',
                  border: '1px solid rgba(148,163,184,0.4)',
                  transform: `rotate(-2deg) scale(${interpolate(idle, [0, 1], [1.12, 1])})`,
                }}
              >
                {idleLabel}
              </div>
            </div>
          </div>
        </GlassPanel>
      </div>
    </SafeStage>
  );
};
