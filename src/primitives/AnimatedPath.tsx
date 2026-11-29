import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { TOKENS } from '../tokens';

interface AnimatedPathProps {
  d: string;
  length: number;
  startFrame: number;
  duration?: number;
  color?: string;
  /** 沿线流动的发光脉冲点 */
  pulseDot?: boolean;
  /** 每帧前进的路径比例，0.01 ≈ 100 帧走完一圈 */
  pulseSpeed?: number;
  dotRadius?: number;
}

export const AnimatedPath: React.FC<AnimatedPathProps> = ({
  d,
  length,
  startFrame,
  duration = 20,
  color = TOKENS.colors.cyan,
  pulseDot = true,
  pulseSpeed = 0.012,
  dotRadius = 4.5,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (progress <= 0) return null;
  const pulseOffset = -((frame - startFrame) * 6) % (length + 36);
  const dotProgress = (((frame - startFrame) * pulseSpeed) % 1 + 1) % 1;
  const dotDistance = `${(dotProgress * 100).toFixed(3)}%`;
  const dotStyle: React.CSSProperties = {
    offsetPath: `path("${d}")`,
    offsetDistance: dotDistance,
    offsetRotate: '0deg',
  };

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - progress)}
        opacity={0.72}
      />
      {progress >= 0.98 && (
        <path
          d={d}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray={`22 ${length + 22}`}
          strokeDashoffset={pulseOffset}
          opacity={0.92}
        />
      )}
      {pulseDot && progress >= 0.98 && (
        <g>
          <circle
            cx={0}
            cy={0}
            r={dotRadius * 2.2}
            fill={color}
            opacity={0.22}
            style={{ ...dotStyle, filter: `blur(${dotRadius * 1.1}px)` }}
          />
          <circle
            cx={0}
            cy={0}
            r={dotRadius}
            fill="#FFFFFF"
            style={{ ...dotStyle, filter: `drop-shadow(0 0 5px ${color})` }}
          />
        </g>
      )}
    </g>
  );
};
