import React from 'react';
import { AccentKey, TOKENS } from '../tokens';

interface GlassPanelProps {
  width: number;
  height: number;
  accent?: AccentKey;
  padding?: string;
  children: React.ReactNode;
}

/**
 * 统一旗舰暗色底板：顶部径向聚光 + 24px 暗色微点阵 + 1px 冰青微光边 + 顶沿高光。
 */
export const GlassPanel: React.FC<GlassPanelProps> = ({
  width,
  height,
  accent = 'cyan',
  padding = '34px 42px',
  children,
}) => {
  const ac = TOKENS.accents[accent];
  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        padding,
        boxSizing: 'border-box',
        borderRadius: 28,
        backgroundColor: TOKENS.colors.bgCard,
        backgroundImage: [
          `radial-gradient(ellipse 72% 42% at 50% 0%, ${ac.soft}, transparent 72%)`,
          'radial-gradient(rgba(148, 163, 184, 0.13) 1px, transparent 1px)',
        ].join(', '),
        backgroundSize: '100% 100%, 24px 24px',
        border: `1px solid ${TOKENS.colors.borderSubtle}`,
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {children}
    </div>
  );
};
