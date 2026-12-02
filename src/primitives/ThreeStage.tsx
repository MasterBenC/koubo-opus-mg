import React from 'react';
import { ThreeCanvas } from '@remotion/three';

export interface ThreeStageProps {
  width: number;
  height: number;
  cameraPosition?: [number, number, number];
  fov?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * 确定性 Three.js 3D 透明舞台原语（v0.3）：
 * - 原生透明背景（gl.alpha=true），无缝输出 ProRes 4444
 * - 锁死暗色科技棚拍布光（青色主光 + 暗红/翠绿辅光）
 * - 子组件内部严禁使用 useFrame 累加状态，所有旋转/位移必须由 useCurrentFrame() 计算
 */
export const ThreeStage: React.FC<ThreeStageProps> = ({
  width,
  height,
  cameraPosition = [0, 2.2, 6.2],
  fov = 38,
  children,
  style,
}) => {
  return (
    <div style={{ position: 'relative', width, height, ...style }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
        gl={{
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.55} color="#CBD5E1" />
        <directionalLight position={[4, 6, 5]} intensity={1.35} color="#00E5FF" />
        <directionalLight position={[-5, -3, 3]} intensity={0.75} color="#10B981" />
        <pointLight position={[0, 3, 2]} intensity={0.9} color="#F1F5F9" />
        {children}
      </ThreeCanvas>
    </div>
  );
};
