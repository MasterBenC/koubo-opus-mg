export type StageMode = 'top_card' | 'arch_pip' | 'full';
export type AccentKey = 'cyan' | 'emerald' | 'alert';

export const TOKENS = {
  colors: {
    bgDeep: '#0B1120',
    bgCard: 'rgba(11, 17, 32, 0.94)',
    bgSurface: 'rgba(17, 27, 46, 0.88)',
    bgSurfaceActive: 'linear-gradient(145deg, rgba(19, 34, 56, 0.97), rgba(11, 17, 32, 0.97))',
    borderSubtle: 'rgba(6, 182, 212, 0.34)',
    borderMuted: 'rgba(148, 163, 184, 0.20)',
    cyan: '#06B6D4',      // 主强调色：青
    emerald: '#10B981',   // 正向/激活色：翠绿
    alert: '#EF4444',     // 风险/负现金流（克制使用）
    textPrimary: '#F1F5F9',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
  },
  accents: {
    cyan: {
      main: '#06B6D4',
      soft: 'rgba(6, 182, 212, 0.15)',
      glow: 'rgba(6, 182, 212, 0.28)',
      border: 'rgba(6, 182, 212, 0.58)',
    },
    emerald: {
      main: '#10B981',
      soft: 'rgba(16, 185, 129, 0.15)',
      glow: 'rgba(16, 185, 129, 0.24)',
      border: 'rgba(16, 185, 129, 0.55)',
    },
    alert: {
      main: '#EF4444',
      soft: 'rgba(239, 68, 68, 0.15)',
      glow: 'rgba(239, 68, 68, 0.26)',
      border: 'rgba(239, 68, 68, 0.58)',
    },
  },
  font: {
    sans: '"HarmonyOS Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    mono: '"JetBrains Mono", "Cascadia Code", "Fira Code", Consolas, monospace',
  },
  stage: {
    top_card: { width: 892, height: 640 },
    arch_pip: { width: 892, height: 920 },
    full: { width: 1080, height: 1920 },
  },
  spring: {
    smooth: { damping: 18, stiffness: 135, mass: 0.9 },
    snappy: { damping: 16, stiffness: 170, mass: 0.8 },
  },
} as const;
