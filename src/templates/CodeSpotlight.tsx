import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GlassPanel } from '../primitives/GlassPanel';
import { SafeStage } from '../primitives/SafeStage';
import { StageMode, TOKENS } from '../tokens';

export interface CodeSpotlightProps {
  mode: StageMode;
  durationInFrames?: number;
  filename: string;
  headline?: string;
  lines: string[];
  highlightLines?: number[];
  callout?: string;
}

export const CodeSpotlight: React.FC<CodeSpotlightProps> = ({
  mode = 'arch_pip',
  filename,
  headline,
  lines,
  highlightLines = [],
  callout,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;

  const hlSet = new Set(highlightLines);
  const spotlightOn = interpolate(frame, [18, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SafeStage mode={mode}>
      <GlassPanel width={stageW} height={stageH} accent="cyan" padding="28px 34px">
        {headline && (
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: TOKENS.colors.textPrimary,
              marginBottom: 18,
              letterSpacing: '-0.02em',
            }}
          >
            {headline}
          </div>
        )}

        <div
          style={{
            flex: 1,
            borderRadius: 18,
            backgroundColor: '#050914',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              height: 44,
              padding: '0 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'rgba(15, 23, 42, 0.9)',
              borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{ width: 11, height: 11, borderRadius: 999, backgroundColor: '#475569' }} />
              <span style={{ width: 11, height: 11, borderRadius: 999, backgroundColor: '#475569' }} />
              <span style={{ width: 11, height: 11, borderRadius: 999, backgroundColor: TOKENS.colors.emerald }} />
            </div>
            <span
              style={{
                fontFamily: TOKENS.font.mono,
                fontSize: 16,
                color: TOKENS.colors.cyan,
                letterSpacing: '0.04em',
              }}
            >
              {filename}
            </span>
          </div>

          <div
            style={{
              padding: '18px 0',
              fontFamily: TOKENS.font.mono,
              fontSize: mode === 'arch_pip' ? 21 : 19,
              lineHeight: 1.65,
              flex: 1,
              overflow: 'hidden',
            }}
          >
            {lines.slice(0, 16).map((line, i) => {
              const lineNo = i + 1;
              const isFocus = hlSet.size === 0 || hlSet.has(lineNo);
              const enterSp = spring({
                frame: Math.max(0, frame - (4 + i * 2)),
                fps,
                config: TOKENS.spring.snappy,
              });

              const dimmedOpacity = isFocus ? 1 : interpolate(spotlightOn, [0, 1], [0.85, 0.28]);

              return (
                <div
                  key={lineNo}
                  style={{
                    display: 'flex',
                    padding: '3px 22px',
                    backgroundColor:
                      hlSet.has(lineNo)
                        ? `rgba(56, 189, 248, ${(0.16 * spotlightOn).toFixed(3)})`
                        : 'transparent',
                    borderLeft:
                      hlSet.has(lineNo)
                        ? `3px solid rgba(56, 189, 248, ${spotlightOn.toFixed(2)})`
                        : '3px solid transparent',
                    opacity: enterSp * dimmedOpacity,
                    whiteSpace: 'pre',
                  }}
                >
                  <span
                    style={{
                      width: 38,
                      flexShrink: 0,
                      color: hlSet.has(lineNo) ? TOKENS.colors.cyan : '#475569',
                      userSelect: 'none',
                    }}
                  >
                    {String(lineNo).padStart(2, '0')}
                  </span>
                  <span
                    style={{
                      color: hlSet.has(lineNo) ? '#FFFFFF' : TOKENS.colors.textSecondary,
                      fontWeight: hlSet.has(lineNo) ? 600 : 400,
                    }}
                  >
                    {line}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {callout && (
          <div
            style={{
              marginTop: 18,
              padding: '14px 20px',
              borderRadius: 14,
              backgroundColor: TOKENS.accents.emerald.soft,
              border: `1px solid ${TOKENS.accents.emerald.border}`,
              color: TOKENS.colors.textPrimary,
              fontSize: 22,
              fontWeight: 600,
              opacity: interpolate(frame, [20, 32], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
            }}
          >
            {callout}
          </div>
        )}
      </GlassPanel>
    </SafeStage>
  );
};
