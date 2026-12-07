/**
 * JS mirror of styles/tokens.css, for canvas, SVG and anything computed in code.
 * Keep both files in sync: tests/unit/tokens.test.ts compares them.
 */
export const cssTokens = {
  '--navy-900': '#050B1A',
  '--navy-800': '#0B1E3F',
  '--navy-600': '#16315F',
  '--cyan-400': '#22D3EE',
  '--cyan-200': '#A5F3FC',
  '--white': '#F5F9FF',
  '--white-80': 'rgba(245, 249, 255, 0.8)',
  '--white-60': 'rgba(245, 249, 255, 0.6)',
  '--white-30': 'rgba(245, 249, 255, 0.3)',
  '--white-12': 'rgba(245, 249, 255, 0.12)',
  '--white-06': 'rgba(245, 249, 255, 0.06)',
  '--success': '#39FF88',
  '--warning': '#FF5A6E',

  '--sunset-pink': '#FF5E8A',
  '--sunset-orange': '#FF8A4C',
  '--sunset-peach': '#FFC27A',
  '--sunset-purple': '#7B3FA0',

  '--cyan-glow': 'rgba(34, 211, 238, 0.45)',
  '--cyan-soft': 'rgba(34, 211, 238, 0.16)',
  '--cyan-faint': 'rgba(34, 211, 238, 0.08)',
  '--success-soft': 'rgba(57, 255, 136, 0.14)',
  '--warning-soft': 'rgba(255, 90, 110, 0.14)',
  '--navy-scrim': 'rgba(5, 11, 26, 0.55)',
  '--navy-veil': 'rgba(5, 11, 26, 0.8)',

  '--radius-tile': '24px',
  '--radius-card': '16px',
  '--radius-input': '12px',
  '--radius-sm': '6px',
  '--radius-pill': '999px',

  '--glass-bg': 'rgba(11, 30, 63, 0.45)',
  '--glass-solid': 'rgba(11, 30, 63, 0.92)',
  '--glass-blur': 'blur(24px) saturate(140%)',
  '--glass-blur-sm': 'blur(12px)',
  '--glass-border': '1px solid rgba(245, 249, 255, 0.12)',
  '--glass-highlight': 'inset 0 1px 0 rgba(245, 249, 255, 0.14)',
  '--glass-shadow': '0 24px 64px rgba(5, 11, 26, 0.45)',

  '--font-sans': "var(--font-inter), system-ui, -apple-system, 'Segoe UI', sans-serif",
  '--weight-thin': '200',
  '--weight-light': '300',
  '--weight-regular': '400',
  '--weight-semibold': '600',
  '--text-label': '11px',
  '--text-xs': '12px',
  '--text-sm': '14px',
  '--text-md': '16px',
  '--text-lg': '20px',
  '--text-xl': '28px',
  '--text-2xl': '40px',
  '--text-3xl': '56px',
  '--text-display': '72px',
  '--label-tracking': '0.18em',
  '--headline-tracking': '-0.02em',
  '--title-tracking': '0.5em',
  '--leading-tight': '1.1',
  '--leading-body': '1.55',

  '--space-1': '4px',
  '--space-2': '8px',
  '--space-3': '12px',
  '--space-4': '16px',
  '--space-5': '24px',
  '--space-6': '32px',
  '--space-7': '48px',
  '--space-8': '64px',
  '--space-9': '96px',

  '--ease-out': 'cubic-bezier(0.22, 1, 0.36, 1)',
  '--ease-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
  '--fast': '150ms',
  '--base': '300ms',
  '--slow': '600ms',
  '--zoom': '700ms',
  '--stagger': '60ms',
  '--cinematic': '1200ms',

  '--z-world': '0',
  '--z-backdrop': '1',
  '--z-overlay': '2',
  '--z-content': '10',
  '--z-zoom': '20',
  '--z-hud': '30',
  '--z-modal': '40',
  '--z-toast': '50',
  '--z-banner': '60',
  '--z-intro': '70',
  '--z-fps': '80',
} as const;

export type CssToken = keyof typeof cssTokens;

/** Colours as hex, for canvas and SVG. */
export const color = {
  navy900: cssTokens['--navy-900'],
  navy800: cssTokens['--navy-800'],
  navy600: cssTokens['--navy-600'],
  cyan400: cssTokens['--cyan-400'],
  cyan200: cssTokens['--cyan-200'],
  white: cssTokens['--white'],
  success: cssTokens['--success'],
  warning: cssTokens['--warning'],
  sunsetPink: cssTokens['--sunset-pink'],
  sunsetOrange: cssTokens['--sunset-orange'],
  sunsetPeach: cssTokens['--sunset-peach'],
  sunsetPurple: cssTokens['--sunset-purple'],
} as const;

export type ColorName = keyof typeof color;

/** Motion in milliseconds and as easing functions usable in JS. */
export const motion = {
  fast: 150,
  base: 300,
  slow: 600,
  zoom: 700,
  stagger: 60,
  cinematic: 1200,
  easeOut: cssTokens['--ease-out'],
  easeInOut: cssTokens['--ease-in-out'],
} as const;

/** Cubic-bezier evaluators matching --ease-out and --ease-in-out, for rAF animation. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sx(t) - x;
      const d = dx(t);
      if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}

export const ease = {
  out: bezier(0.22, 1, 0.36, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
};

export const radius = {
  tile: 24,
  card: 16,
  input: 12,
} as const;

/** Parse "#RRGGBB" into [r, g, b]. */
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** rgba() string from a token hex colour and an alpha. */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** Linear mix of two token colours, t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): [number, number, number] {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return [0, 1, 2].map((i) => Math.round(ca[i] + (cb[i] - ca[i]) * t)) as [number, number, number];
}

export function rgbString([r, g, b]: [number, number, number], a = 1): string {
  return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
}
