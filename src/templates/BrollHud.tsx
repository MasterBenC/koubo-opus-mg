import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SafeStage } from '../primitives/SafeStage';
import { AccentKey, StageMode, TOKENS } from '../tokens';

export interface BrollHudProps {
  mode: StageMode;
  durationInFrames?: number;
  badgeLabel?: string;
  sourceName?: string;
  publishDate?: string;
  keywords?: string[];
  accent?: AccentKey;
}

/**
 * 纯透明 B-roll 前景 HUD：不铺底色，只加微光圆角框、来源角标与关键词条。
 * B-roll 本体由 03_ffmpeg_compose.py 在 FFmpeg 层合成，本组件只负责叠加信息层。
 */
export const BrollHud: React.FC<BrollHudProps> = ({
  mode = 'arch_pip',
  badgeLabel = '资料画面',
  sourceName = '来源',
  publishDate = '',
  keywords = [],
  accent = 'cyan',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stageW = TOKENS.stage[mode].width;
  const stageH = TOKENS.stage[mode].height;
  const ac = TOKENS.accents[accent];
  const enter = spring({ frame, fps, config: TOKENS.spring.smooth });
  const badgeIn = spring({ frame: Math.max(0, frame - 8), fps, config: TOKENS.spring.snappy });
  const scan = interpolate(frame % 150, [0, 150], [-0.2, 1.2]);

  return (
    <SafeStage mode={mode}>
      <div style={{ position: 'relative', width: stageW, height: stageH }}>
        <div
          style={{
            position: 'absolute',
            inset: 22,
            borderRadius: 28,
            border: `1px solid ${ac.border}`,
            boxShadow: `inset 0 0 44px ${ac.glow}, 0 0 22px rgba(0,0,0,0.18)`,
            opacity: enter,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${scan * 100}%`,
              width: 120,
              background: `linear-gradient(90deg, transparent, ${ac.soft}, transparent)`,
              opacity: 0.28,
              transform: 'skewX(-14deg)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(11,17,32,0.34) 0%, transparent 18%, transparent 78%, rgba(11,17,32,0.42) 100%)',
            }}
          />
        </div>

        {[0, 1, 2, 3].map((corner) => {
          const isTop = corner < 2;
          const isLeft = corner % 2 === 0;
          return (
            <span
              key={corner}
              style={{
                position: 'absolute',
                width: 34,
                height: 34,
                borderColor: ac.main,
                borderStyle: 'solid',
                borderTopWidth: isTop ? 2 : 0,
                borderBottomWidth: isTop ? 0 : 2,
                borderLeftWidth: isLeft ? 2 : 0,
                borderRightWidth: isLeft ? 0 : 2,
                top: isTop ? 16 : undefined,
                bottom: isTop ? undefined : 16,
                left: isLeft ? 16 : undefined,
                right: isLeft ? undefined : 16,
                opacity: enter * 0.9,
              }}
            />
          );
        })}

        <div
          style={{
            position: 'absolute',
            left: 42,
            top: 38,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 16px 10px 12px',
            borderRadius: 999,
            backgroundColor: 'rgba(8, 13, 25, 0.86)',
            border: `1px solid ${ac.border}`,
            boxShadow: `0 10px 28px rgba(0,0,0,0.38), 0 0 18px ${ac.soft}`,
            opacity: badgeIn,
            transform: `translateX(${interpolate(badgeIn, [0, 1], [-18, 0])}px)`,
          }}
        >
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: 999,
              backgroundColor: ac.main,
              boxShadow: `0 0 12px ${ac.main}`,
              opacity: 0.5 + 0.5 * Math.abs(Math.sin(frame / 9)),
            }}
          />
          <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.08em', color: ac.main }}>
            {badgeLabel}
          </span>
          <span style={{ width: 1, height: 16, backgroundColor: TOKENS.colors.borderMuted }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: TOKENS.colors.textSecondary }}>
            {sourceName}
            {publishDate ? ` · ${publishDate}` : ''}
          </span>
        </div>

        {keywords.length > 0 && (
          <div
            style={{
              position: 'absolute',
              left: 42,
              right: 42,
              bottom: 40,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              opacity: interpolate(frame, [18, 30], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              transform: `translateY(${interpolate(
                spring({ frame: Math.max(0, frame - 18), fps, config: TOKENS.spring.smooth }),
                [0, 1],
                [12, 0]
              )}px)`,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: '0.16em',
                color: TOKENS.colors.textMuted,
                marginRight: 2,
              }}
            >
              KEY
            </span>
            {keywords.slice(0, 4).map((word, index) => (
              <span
                key={`${word}-${index}`}
                style={{
                  padding: '7px 13px',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 700,
                  color: TOKENS.colors.textPrimary,
                  backgroundColor: 'rgba(8, 13, 25, 0.78)',
                  border: `1px solid ${ac.border}`,
                  backdropFilter: 'blur(6px)',
                }}
              >
                {word}
              </span>
            ))}
          </div>
        )}
      </div>
    </SafeStage>
  );
};
