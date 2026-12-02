export type StageMode = 'top_card' | 'arch_pip' | 'full';
export type AccentKey = 'cyan' | 'emerald' | 'alert';

/**
 * 强阻尼缓动函数集（严格禁用弹簧晃动，保证数据终端与电影级阻尼质感）
 */
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const segProgress = (frame: number, start: number, duration: number): number =>
  clamp01((frame - start) / Math.max(1, duration));

/** cubic-bezier(0.16, 1, 0.3, 1) 近似：极快切入 + 强阻尼刹停 */
export const easeOutExpo = (t: number): number => {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

/** cubic-bezier(0.22, 1, 0.36, 1) 近似：平滑强阻尼缓出 */
export const easeOutQuart = (t: number): number => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
};

/** cubic-bezier(0.33, 1, 0.68, 1) */
export const easeOutCubic = (t: number): number => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};

/** cubic-bezier(0.65, 0, 0.35, 1) */
export const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** 确定性伪随机数（Mulberry32），Canvas/Three.js 粒子严禁使用 Math.random() */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TOKENS = {
  colors: {
    bgDeep: '#090D16',
    bgNavy: '#0F172A',
    bgCard: 'rgba(15, 23, 42, 0.88)',
    bgSurface: 'rgba(15, 23, 42, 0.78)',
    bgSurfaceActive: 'linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(9, 13, 22, 0.96))',
    borderSubtle: 'rgba(0, 229, 255, 0.36)',
    borderMuted: 'rgba(148, 163, 184, 0.20)',
    cyan: '#00E5FF',      // 核心数据与正向架构高亮
    emerald: '#10B981',   // 正向基准/获批/合规防线
    alert: '#B91C1C',     // 克制暗红：政治抽成/合规红线/制裁风险
    alertBright: '#DC2626',
    textPrimary: '#F1F5F9',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
  },
  accents: {
    cyan: {
      main: '#00E5FF',
      soft: 'rgba(0, 229, 255, 0.14)',
      glow: 'rgba(0, 229, 255, 0.28)',
      border: 'rgba(0, 229, 255, 0.55)',
    },
    emerald: {
      main: '#10B981',
      soft: 'rgba(16, 185, 129, 0.14)',
      glow: 'rgba(16, 185, 129, 0.24)',
      border: 'rgba(16, 185, 129, 0.55)',
    },
    alert: {
      main: '#B91C1C',
      soft: 'rgba(185, 28, 28, 0.18)',
      glow: 'rgba(185, 28, 28, 0.34)',
      border: 'rgba(185, 28, 28, 0.72)',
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
  // 兼容旧模板：阻尼拉满（无回弹晃动）
  spring: {
    smooth: { damping: 28, stiffness: 160, mass: 1.0 },
    snappy: { damping: 26, stiffness: 200, mass: 0.9 },
  },
} as const;
