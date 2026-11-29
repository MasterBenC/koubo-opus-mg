import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { StageMode, TOKENS } from '../tokens';

interface SafeStageProps {
  mode: StageMode;
  children: React.ReactNode;
}

/**
 * 物理边界牢笼组件：
 * 1. 强制统一暗色科技入场（弹簧 + 微虚化 Blur-in）与干净退场；
 * 2. 强制 overflow: hidden，彻底杜绝元素溢出侵入开拍底部 1/4 字幕区。
 */
export const SafeStage: React.FC<SafeStageProps> = ({ mode, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: TOKENS.spring.smooth,
  });

  const exit = interpolate(
    frame,
    [Math.max(1, durationInFrames - 8), durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const translateY = interpolate(enter, [0, 1], [32, 0]);
  const scale = interpolate(enter, [0, 1], [0.965, 1]);
  const blurPx = interpolate(enter, [0, 1], [8, 0]);
  const opacity = Math.min(enter, exit);

  return (
    <AbsoluteFill
      id="safe-stage-root"
      style={{
        backgroundColor: 'transparent',
        fontFamily: TOKENS.font.sans,
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
        filter: blurPx > 0.25 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
        overflow: 'hidden',
      }}
    >
      <div
        id="safe-stage-inner"
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: mode === 'top_card' ? 'flex-start' : 'center',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
