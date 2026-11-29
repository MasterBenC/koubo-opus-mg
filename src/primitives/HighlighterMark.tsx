import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AccentKey, TOKENS } from '../tokens';

export interface HighlighterMarkProps {
  /** 相对父容器的归一化坐标（0-1） */
  x: number;
  y: number;
  w: number;
  h: number;
  startFrame?: number;
  duration?: number;
  mode?: 'marker' | 'box' | 'both';
  accent?: AccentKey;
  label?: string;
  thickness?: number;
}

/**
 * 荧光笔扫过高亮 + 动态框选。坐标用百分比，天然适配 CameraRig 的缩放/平移。
 */
export const HighlighterMark: React.FC<HighlighterMarkProps> = ({
  x,
  y,
  w,
  h,
  startFrame = 8,
  duration = 24,
  mode = 'both',
  accent = 'cyan',
  label,
  thickness = 4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ac = TOKENS.accents[accent];
  const sweep = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const boxIn = spring({
    frame: Math.max(0, frame - startFrame - 5),
    fps,
    config: TOKENS.spring.snappy,
  });
  const showMarker = mode === 'marker' || mode === 'both';
  const showBox = mode === 'box' || mode === 'both';

  return (
    <div
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${w * 100}%`,
        height: `${h * 100}%`,
        pointerEvents: 'none',
      }}
    >
      {showMarker && (
        <div
          style={{
            position: 'absolute',
            left: '-1.5%',
            right: '-1.5%',
            top: '18%',
            bottom: '12%',
            overflow: 'hidden',
            borderRadius: 8,
            opacity: 0.72,
            transform: `scaleX(${sweep})`,
            transformOrigin: '0% 50%',
            background: `linear-gradient(90deg, ${ac.soft} 0%, ${ac.main} 72%, #FFFFFF 100%)`,
            boxShadow: `0 0 26px ${ac.glow}`,
            mixBlendMode: 'screen',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${Math.max(0, sweep * 100 - 6)}%`,
              width: '6%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9))',
              opacity: sweep > 0 && sweep < 1 ? 1 : 0,
            }}
          />
        </div>
      )}

      {showBox && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            border: `${Math.max(1, thickness)}px solid ${ac.main}`,
            borderRadius: 8,
            opacity: boxIn * 0.92,
            boxShadow: `0 0 22px ${ac.glow}, inset 0 0 18px ${ac.soft}`,
            transform: `scale(${interpolate(boxIn, [0, 1], [0.94, 1])})`,
          }}
        >
          {[0, 1, 2, 3].map((i) => {
            const isTop = i < 2;
            const isLeft = i % 2 === 0;
            return (
              <span
                key={i}
                style={{
                  position: 'absolute',
                  width: 16,
                  height: 16,
                  borderColor: '#FFFFFF',
                  borderStyle: 'solid',
                  borderTopWidth: isTop ? 3 : 0,
                  borderBottomWidth: isTop ? 0 : 3,
                  borderLeftWidth: isLeft ? 3 : 0,
                  borderRightWidth: isLeft ? 0 : 3,
                  top: isTop ? -2 : undefined,
                  bottom: isTop ? undefined : -2,
                  left: isLeft ? -2 : undefined,
                  right: isLeft ? undefined : -2,
                  opacity: 0.9,
                }}
              />
            );
          })}
        </div>
      )}

      {label && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: '100%',
            marginTop: 8,
            padding: '5px 12px',
            borderRadius: 999,
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: ac.main,
            backgroundColor: 'rgba(8, 13, 25, 0.86)',
            border: `1px solid ${ac.border}`,
            opacity: interpolate(frame, [startFrame + duration - 4, startFrame + duration + 6], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `translateY(${interpolate(boxIn, [0, 1], [8, 0])}px)`,
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
