import React, { useEffect, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export interface CanvasDrawContext {
  frame: number;
  fps: number;
  durationInFrames: number;
  width: number;
  height: number;
  progress: number;
}

export interface CanvasMotionStageProps {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, state: CanvasDrawContext) => void;
  style?: React.CSSProperties;
}

/**
 * 确定性 HTML5 Canvas 2D 动效原语（v0.3）：
 * 严格由 useCurrentFrame() 同步绘制，支持高分辨率透明通道输出。
 * 适合粒子消散、高压电网脉冲、流体成本光流、动态折线等高密度动效。
 */
export const CanvasMotionStage: React.FC<CanvasMotionStageProps> = ({
  width,
  height,
  draw,
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, width, height);
    draw(ctx, {
      frame,
      fps,
      durationInFrames,
      width,
      height,
      progress: Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1))),
    });
    ctx.restore();
  }, [draw, durationInFrames, fps, frame, height, width]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        display: 'block',
        width,
        height,
        ...style,
      }}
    />
  );
};

/** 辅助：在 Canvas 上绘制极低透明度战术细网格 */
export function drawTacticalGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  gridSize = 44,
  alpha = 0.06
) {
  ctx.save();
  ctx.strokeStyle = `rgba(0, 229, 255, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = gridSize; x < width; x += gridSize) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = gridSize; y < height; y += gridSize) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}
