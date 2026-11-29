import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { AccentKey, StageMode, TOKENS } from '../tokens';

export interface StepItem {
  code?: string;
  title: string;
  desc?: string;
}

export interface StepLadderProps {
  mode: StageMode;
  durationInFrames?: number;
  eyebrow?: string;
  headline: string;
  accent?: AccentKey;
  steps: StepItem[];
}

export const StepLadder: React.FC<StepLadderProps> = ({
  mode = 'top_card',
  eyebrow = 'EXECUTION PLAYBOOK',
  headline,
  accent = 'emerald',
  steps,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const ac = TOKENS.accents[accent];

  const list = steps.slice(0, 4);
  const interval = Math.max(14, Math.floor((durationInFrames - 30) / Math.max(1, list.length)));
  const activeIdx = Math.min(list.length - 1, Math.floor(Math.max(0, frame - 6) / interval));
  const railProgress = interpolate(
    frame,
    [6, 6 + interval * Math.max(1, list.length - 1) + 12],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <SafeStage mode={mode}>
      <GlassPanel width={stageW} height={stageH} accent={accent} padding="32px 42px">
        <div style={{ marginBottom: 26 }}>
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: ac.main,
              textTransform: 'uppercase',
              marginBottom: 8,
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
            }}
          >
            {headline}
          </div>
        </div>

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
          <div
            style={{
              position: 'absolute',
              left: 22,
              top: 24,
              bottom: 24,
              width: 2,
              backgroundColor: 'rgba(148, 163, 184, 0.18)',
            }}
          >
            <div
              style={{
                width: '100%',
                height: `${railProgress * 100}%`,
                background: `linear-gradient(180deg, ${TOKENS.colors.cyan}, ${ac.main})`,
                boxShadow: `0 0 12px ${ac.glow}`,
              }}
            />
          </div>

          {list.map((st, idx) => {
            const startF = 6 + idx * interval;
            const sp = spring({
              frame: Math.max(0, frame - startF),
              fps,
              config: TOKENS.spring.smooth,
            });
            const isVisible = frame >= startF;
            const isActive = idx === activeIdx;

            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  opacity: isVisible ? sp * (isActive ? 1 : 0.72) : 0,
                  transform: `translateX(${interpolate(sp, [0, 1], [24, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 999,
                    flexShrink: 0,
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: TOKENS.font.mono,
                    fontSize: 18,
                    fontWeight: 700,
                    color: isActive ? '#060B16' : ac.main,
                    backgroundColor: isActive ? ac.main : '#0B1324',
                    border: `2px solid ${ac.main}`,
                    boxShadow: isActive ? `0 0 22px ${ac.glow}` : 'none',
                  }}
                >
                  {st.code || `0${idx + 1}`}
                </div>

                <div
                  style={{
                    flex: 1,
                    padding: '16px 22px',
                    borderRadius: 16,
                    background: isActive ? TOKENS.colors.bgSurfaceActive : TOKENS.colors.bgSurface,
                    border: `1px solid ${isActive ? ac.border : TOKENS.colors.borderMuted}`,
                    boxShadow: isActive ? `0 0 24px ${ac.glow}` : 'none',
                  }}
                >
                  <div
                    style={{
                      fontSize: 26,
                      fontWeight: 700,
                      color: TOKENS.colors.textPrimary,
                      lineHeight: 1.25,
                    }}
                  >
                    {st.title}
                  </div>
                  {st.desc && (
                    <div
                      style={{
                        fontSize: 19,
                        color: TOKENS.colors.textMuted,
                        marginTop: 5,
                        lineHeight: 1.35,
                      }}
                    >
                      {st.desc}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassPanel>
    </SafeStage>
  );
};
