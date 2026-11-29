import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AccentKey, TOKENS } from '../tokens';

export interface AmbientStageProps {
  width?: number;
  height?: number;
  accent?: AccentKey;
  gridSize?: number;
  intensity?: number;
}

/**
 * 极低饱和度动态点阵 + 慢速呼吸环境光。
 * 点阵位移与光斑呼吸都由 frame 计算，暂停时也有微动质感。
 */
export const AmbientStage: React.FC<AmbientStageProps> = ({
  width,
  height,
  accent = 'cyan',
  gridSize = 26,
  intensity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ac = TOKENS.accents[accent];
  const enter = spring({ frame, fps, config: TOKENS.spring.smooth });

  const breath = 0.5 + 0.5 * Math.sin((frame / fps) * 0.9);
  const driftX = Math.sin(frame / 70) * 18 * intensity;
  const driftY = Math.cos(frame / 90) * 12 * intensity;
  const gridX = (frame * 0.07 * intensity) % gridSize;
  const gridY = (frame * 0.045 * intensity) % gridSize;

  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        width,
        height,
        overflow: 'hidden',
        pointerEvents: 'none',
        opacity: enter,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -gridSize,
          backgroundImage:
            'radial-gradient(circle, rgba(148, 163, 184, 0.19) 1px, transparent 1.35px)',
          backgroundSize: `${gridSize}px ${gridSize}px`,
          backgroundPosition: `${gridX}px ${gridY}px`,
          opacity: 0.34 * intensity,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '72%',
          height: '56%',
          left: '14%',
          top: '8%',
          borderRadius: '50%',
          background: `radial-gradient(ellipse at center, ${ac.soft} 0%, transparent 68%)`,
          filter: 'blur(34px)',
          opacity: interpolate(breath, [0, 1], [0.22, 0.5]) * intensity,
          transform: `translate3d(${driftX}px, ${driftY}px, 0) scale(${1 + breath * 0.05})`,
          mixBlendMode: 'screen',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '48%',
          height: '38%',
          right: '-6%',
          bottom: '-4%',
          borderRadius: '50%',
          background:
            'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.12) 0%, transparent 70%)',
          filter: 'blur(44px)',
          opacity: interpolate(breath, [0, 1], [0.3, 0.12]) * intensity,
          transform: `translate3d(${-driftX * 0.6}px, ${-driftY}px, 0)`,
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};
