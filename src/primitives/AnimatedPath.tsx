import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { TOKENS } from '../tokens';

interface AnimatedPathProps {
  d: string;
  length: number;
  startFrame: number;
  duration?: number;
  color?: string;
}

export const AnimatedPath: React.FC<AnimatedPathProps> = ({
  d,
  length,
  startFrame,
  duration = 20,
  color = TOKENS.colors.cyan,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (progress <= 0) return null;
  const pulseOffset = -((frame - startFrame) * 6) % (length + 36);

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
    </g>
  );
};
