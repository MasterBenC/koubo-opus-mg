import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TOKENS } from '../tokens';

export interface CameraKeyframe {
  frame: number;
  scale?: number;
  /** 画面内的归一化焦点坐标（0-1），焦点会被平移到画面中心 */
  focusX?: number;
  focusY?: number;
  rotateX?: number;
  rotateY?: number;
}

export interface CameraRigProps {
  children: React.ReactNode;
  width: number;
  height: number;
  keyframes?: CameraKeyframe[];
  /** 没有显式 keyframes 时，在这些节拍上做轻微推进 */
  beatFrames?: number[];
  baseScale?: number;
  focusX?: number;
  focusY?: number;
  perspective?: number;
  rotateX?: number;
  rotateY?: number;
  /** 呼吸/漂移强度，0 表示完全静止 */
  intensity?: number;
}

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function sampleKeyframes(
  frame: number,
  keyframes: CameraKeyframe[],
  key: 'scale' | 'focusX' | 'focusY' | 'rotateX' | 'rotateY',
  fallback: number
): number {
  if (!keyframes.length) return fallback;
  const sorted = [...keyframes].sort((a, b) => a.frame - b.frame);
  const firstValue = sorted[0][key] ?? fallback;
  if (frame <= sorted[0].frame) return firstValue;

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const next = sorted[i];
    if (frame <= next.frame) {
      const from = prev[key] ?? fallback;
      const to = next[key] ?? from;
      const t = smoothstep((frame - prev.frame) / Math.max(1, next.frame - prev.frame));
      return interpolate(t, [0, 1], [from, to], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    }
  }
  return sorted[sorted.length - 1][key] ?? fallback;
}

/**
 * 镜头机位：用 keyframes / beats 驱动推进、焦点平移和轻微 3D 透视。
 * 只吃 useCurrentFrame 派生的值，静止帧也能被缓存成确定画面。
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  children,
  width,
  height,
  keyframes = [],
  beatFrames = [],
  baseScale = 1,
  focusX = 0.5,
  focusY = 0.5,
  perspective = 1200,
  rotateX = 0,
  rotateY = 0,
  intensity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const settle = spring({
    frame,
    fps,
    config: TOKENS.spring.smooth,
  });

  let beatBoost = 0;
  for (const beat of beatFrames) {
    if (frame >= beat) {
      const t = (frame - beat) / 12;
      if (t < 1) beatBoost = Math.max(beatBoost, Math.sin(Math.PI * t) * 0.045);
    }
  }

  const driftX = Math.sin(frame / 44) * 0.0024 * intensity;
  const driftY = Math.cos(frame / 57) * 0.0018 * intensity;
  const scaleTarget = sampleKeyframes(frame, keyframes, 'scale', baseScale + beatBoost);
  const scale = Math.max(0.2, scaleTarget * interpolate(settle, [0, 1], [0.965, 1]));
  const fx = Math.min(1, Math.max(0, sampleKeyframes(frame, keyframes, 'focusX', focusX) + driftX));
  const fy = Math.min(1, Math.max(0, sampleKeyframes(frame, keyframes, 'focusY', focusY) + driftY));
  const rx = sampleKeyframes(frame, keyframes, 'rotateX', rotateX);
  const ry = sampleKeyframes(frame, keyframes, 'rotateY', rotateY);

  // 把 (fx, fy) 这个点平移到画面正中；父层 overflow:hidden 负责裁掉边缘。
  const tx = width / 2 - fx * width * scale;
  const ty = height / 2 - fy * height * scale;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '50% 50%',
          transform: `perspective(${perspective}px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`,
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
};
