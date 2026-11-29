import React from 'react';
import { staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { AmbientStage } from '../primitives/AmbientStage';
import { CameraRig, CameraKeyframe } from '../primitives/CameraRig';
import { GlassPanel } from '../primitives/GlassPanel';
import { HighlighterMark } from '../primitives/HighlighterMark';
import { SafeStage } from '../primitives/SafeStage';
import { AccentKey, StageMode, TOKENS } from '../tokens';

export interface NewsHighlight {
  /** 归一化坐标（0-1），相对截图展示区域 */
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  accent?: AccentKey;
  mode?: 'marker' | 'box' | 'both';
  startFrame?: number;
}

export interface NewsSpotlightProps {
  mode: StageMode;
  durationInFrames?: number;
  /** public/ 下路径、work/media 本地路径（preflight 会自动复制），或 data URI */
  src?: string;
  kicker?: string;
  sourceName?: string;
  publishDate?: string;
  headline?: string;
  highlights?: NewsHighlight[];
  accent?: AccentKey;
  cameraZoom?: number;
  focusX?: number;
  focusY?: number;
}

function resolveImageSrc(src: string): string {
  if (/^(data:|https?:|blob:)/i.test(src)) return src;
  return staticFile(src);
}

export const NewsSpotlight: React.FC<NewsSpotlightProps> = ({
  mode = 'top_card',
  src = '',
  kicker = 'NEWS EVIDENCE',
  sourceName = '来源',
  publishDate = '',
  headline = '',
  highlights = [],
  accent = 'cyan',
  cameraZoom = 1.18,
  focusX,
  focusY,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const ac = TOKENS.accents[accent];
  const imageH = mode === 'top_card' ? 348 : 596;
  const imageW = stageW - 70;

  const primary = highlights[0];
  const targetX = focusX ?? (primary ? primary.x + primary.w / 2 : 0.5);
  const targetY = focusY ?? (primary ? primary.y + primary.h / 2 : 0.5);

  const keyframes: CameraKeyframe[] = [
    { frame: 0, scale: 1.035, focusX: 0.5, focusY: 0.5, rotateX: 0.6, rotateY: -0.8 },
    { frame: Math.max(18, Math.round(durationInFrames * 0.22)), scale: 1.08, focusX: targetX, focusY: targetY },
    { frame: Math.max(36, Math.round(durationInFrames * 0.68)), scale: cameraZoom, focusX: targetX, focusY: targetY, rotateX: 0, rotateY: 0 },
  ];

  const imageSrc = src ? resolveImageSrc(src) : '';

  return (
    <SafeStage mode={mode}>
      <div style={{ position: 'relative', width: stageW, height: stageH }}>
        <AmbientStage width={stageW} height={stageH} accent={accent} intensity={0.8} />
        <GlassPanel width={stageW} height={stageH} accent={accent} padding="26px 34px">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: 54,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.18em',
                color: ac.main,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: ac.main,
                  boxShadow: `0 0 12px ${ac.main}`,
                  opacity: 0.55 + 0.45 * Math.abs(Math.sin(frame / 11)),
                }}
              />
              {kicker}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  padding: '5px 12px',
                  borderRadius: 999,
                  fontSize: 15,
                  fontWeight: 700,
                  color: TOKENS.colors.textSecondary,
                  backgroundColor: 'rgba(17, 27, 46, 0.86)',
                  border: `1px solid ${TOKENS.colors.borderMuted}`,
                }}
              >
                {sourceName}
              </span>
              {publishDate && (
                <span style={{ fontSize: 14, color: TOKENS.colors.textMuted, fontVariantNumeric: 'tabular-nums' }}>
                  {publishDate}
                </span>
              )}
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              width: imageW,
              height: imageH,
              marginTop: 12,
              borderRadius: 18,
              overflow: 'hidden',
              border: `1px solid ${ac.border}`,
              boxShadow: `0 20px 54px rgba(0,0,0,0.58), 0 0 28px ${ac.glow}`,
              backgroundColor: '#0B1120',
              flexShrink: 0,
            }}
          >
            {imageSrc ? (
              <CameraRig
                width={imageW}
                height={imageH}
                keyframes={keyframes}
                baseScale={1.035}
                focusX={targetX}
                focusY={targetY}
                intensity={0.35}
              >
                <img
                  src={imageSrc}
                  alt={headline || sourceName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {highlights.map((mark, index) => (
                  <HighlighterMark
                    key={index}
                    x={mark.x}
                    y={mark.y}
                    w={mark.w}
                    h={mark.h}
                    accent={mark.accent || accent}
                    label={mark.label}
                    mode={mark.mode || 'both'}
                    startFrame={mark.startFrame ?? 16 + index * 10}
                  />
                ))}
              </CameraRig>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundImage:
                    'linear-gradient(135deg, rgba(6,182,212,0.08), transparent 55%), radial-gradient(rgba(148,163,184,0.16) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 22px 22px',
                  color: TOKENS.colors.textMuted,
                  fontSize: 18,
                  letterSpacing: '0.16em',
                }}
              >
                NEWS SCREENSHOT
              </div>
            )}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                background:
                  'linear-gradient(180deg, rgba(11,17,32,0.18) 0%, transparent 26%, transparent 72%, rgba(11,17,32,0.46) 100%)',
              }}
            />
          </div>

          {headline && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                marginTop: 'auto',
                paddingTop: 16,
              }}
            >
              <span style={{ width: 4, height: 34, borderRadius: 999, backgroundColor: ac.main, boxShadow: `0 0 14px ${ac.glow}` }} />
              <div
                style={{
                  fontSize: mode === 'top_card' ? 27 : 30,
                  fontWeight: 700,
                  lineHeight: 1.24,
                  color: TOKENS.colors.textPrimary,
                  letterSpacing: '-0.02em',
                }}
              >
                {headline}
              </div>
            </div>
          )}
        </GlassPanel>
      </div>
    </SafeStage>
  );
};
