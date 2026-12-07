'use client';
/**
 * Inline-SVG scenes for the six home tiles, in two sizes:
 * - "tile": a complete little picture with its own sky (240×240);
 * - "backdrop": the big version used behind the home row and inside a section. It has a
 *   transparent sky so the living canvas world (sky, sun, skyline) shows through.
 * Only an `active` scene animates (CSS classes in scenes.module.css).
 */
import { useId, type ReactNode } from 'react';
import { alpha, color } from '@/lib/tokens';
import type { SceneId } from '@/lib/routes';
import styles from './scenes.module.css';

type Variant = 'tile' | 'backdrop';
type SceneProps = { id: SceneId; variant: Variant; active: boolean; className?: string };

const N9 = color.navy900;
const N8 = color.navy800;
const N6 = color.navy600;
const CY = color.cyan400;
const CY2 = color.cyan200;
const PK = color.sunsetPink;
const OR = color.sunsetOrange;
const PE = color.sunsetPeach;
const PU = color.sunsetPurple;
const WH = color.white;

/** Deterministic pseudo-random numbers so server and client render the same SVG. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function SceneArt({ id, variant, active, className }: SceneProps) {
  const uid = useId().replace(/:/g, '');
  const cls = [styles.scene, active ? styles.active : '', className ?? ''].join(' ');
  if (variant === 'tile') {
    return (
      <svg className={cls} viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        {TILE[id](uid)}
      </svg>
    );
  }
  const art = BACKDROP[id](uid);
  if (!art) return null;
  return (
    <svg className={cls} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {art}
    </svg>
  );
}

function SkyGradient({ id, stops }: { id: string; stops: [number, string][] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
}

const SUNSET: [number, string][] = [
  [0, N9],
  [0.3, PU],
  [0.6, PK],
  [0.8, OR],
  [1, PE],
];
const NIGHT: [number, string][] = [
  [0, N9],
  [0.6, N8],
  [1, N6],
];

function NeonGlow({ id }: { id: string }) {
  return (
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.2" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  );
}

function Stars({ n, w, h, seed, size = 1 }: { n: number; w: number; h: number; seed: number; size?: number }) {
  const r = seeded(seed);
  return (
    <g fill={WH}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={(r() * w).toFixed(1)} cy={(r() * h).toFixed(1)} r={((0.3 + r() * 0.7) * size).toFixed(2)} opacity={(0.3 + r() * 0.6).toFixed(2)} />
      ))}
    </g>
  );
}

/** A palm silhouette rooted at (0, 0), growing upwards, `h` tall. */
function Palm({ h, lean = 0.15, swayClass, delay = 0 }: { h: number; lean?: number; swayClass?: string; delay?: number }) {
  const cx = lean * h;
  const cy = -h * 0.82;
  const frond = (a: number, len: number, droop: number) => {
    const ex = cx + Math.cos(a) * len;
    const ey = cy + Math.sin(a) * len * 0.5 + droop;
    const mx = cx + Math.cos(a) * len * 0.55;
    const my = cy + Math.sin(a) * len * 0.55 - h * 0.05;
    const w = h * 0.035;
    return `M${cx.toFixed(1)} ${cy.toFixed(1)} Q${mx.toFixed(1)} ${(my - w).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} Q${mx.toFixed(1)} ${(my + w).toFixed(1)} ${cx.toFixed(1)} ${(cy + w * 0.6).toFixed(1)}Z`;
  };
  const angles = [-3.2, -2.7, -2.25, -1.8, -1.35, -0.9, -0.45, 0.05];
  return (
    <g className={swayClass} style={{ animationDelay: `${delay}s` }}>
      <path d={`M${-h * 0.03} 0 Q${cx * 0.2} ${-h * 0.45} ${cx - h * 0.012} ${cy} L${cx + h * 0.012} ${cy} Q${cx * 0.2 + h * 0.03} ${-h * 0.45} ${h * 0.03} 0Z`} fill={N9} />
      {angles.map((a, i) => (
        <path key={i} d={frond(a, h * (0.32 + (i % 3) * 0.05), h * (0.08 + (i % 2) * 0.06))} fill={N9} />
      ))}
      <circle cx={cx} cy={cy + h * 0.02} r={h * 0.02} fill={N9} />
    </g>
  );
}

/** Rows of windows on a rect, some with a blink/pattern class and staggered delays. */
function Windows({
  x,
  y,
  cols,
  rows,
  dx,
  dy,
  w,
  h,
  seed,
  lit = 0.45,
  fill = PE,
  animClass,
  wave = false,
}: {
  x: number;
  y: number;
  cols: number;
  rows: number;
  dx: number;
  dy: number;
  w: number;
  h: number;
  seed: number;
  lit?: number;
  fill?: string;
  animClass?: string;
  wave?: boolean;
}) {
  const r = seeded(seed);
  const out: ReactNode[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const on = r() < lit;
      const animated = animClass && (wave || r() < 0.35);
      out.push(
        <rect
          key={`${row}-${col}`}
          x={x + col * dx}
          y={y + row * dy}
          width={w}
          height={h}
          fill={on || wave ? fill : alpha(WH, 0.06)}
          opacity={on ? 0.9 : wave ? 0.15 : 1}
          className={animated ? animClass : undefined}
          style={animated ? { animationDelay: wave ? `${(rows - row) * 0.12 + col * 0.03}s` : `${(r() * 3).toFixed(2)}s` } : undefined}
        />,
      );
    }
  }
  return <g>{out}</g>;
}

// ---------------------------------------------------------------- tile scenes

const TILE: Record<SceneId, (uid: string) => ReactNode> = {
  skyline: (uid) => (
    <>
      <defs>
        <SkyGradient id={`${uid}-sky`} stops={SUNSET} />
        <linearGradient id={`${uid}-sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PE} />
          <stop offset="1" stopColor={PK} />
        </linearGradient>
        <mask id={`${uid}-cut`}>
          <rect width="240" height="240" fill={WH} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x="0" y={150 + i * 9} width="240" height={1.5 + i * 0.9} fill={N9} />
          ))}
        </mask>
      </defs>
      <rect width="240" height="240" fill={`url(#${uid}-sky)`} />
      <circle cx="150" cy="150" r="50" fill={`url(#${uid}-sun)`} mask={`url(#${uid}-cut)`} />
      <path d="M0 170 V150 h14 v-12 h12 v18 h10 v-26 h14 v22 h12 v-8 h16 v16 h10 v-30 h12 v28 h14 v-14 h18 v20 h12 v-24 h14 v18 h12 v-10 h16 v14 h12 v-6 h10 V170Z" fill={alpha(PU, 0.85)} />
      <g fill={N8}>
        <rect x="8" y="118" width="34" height="122" />
        <rect x="48" y="92" width="30" height="148" />
        <rect x="84" y="134" width="40" height="106" />
        <rect x="170" y="104" width="34" height="136" />
        <rect x="208" y="128" width="32" height="112" />
        <rect x="61" y="80" width="4" height="12" />
      </g>
      <g stroke={CY} strokeWidth="1.5">
        <line x1="48" y1="92" x2="78" y2="92" />
        <line x1="170" y1="104" x2="204" y2="104" stroke={PK} />
      </g>
      <Windows x={13} y={124} cols={4} rows={10} dx={7} dy={10} w={3} h={5} seed={3} animClass={styles.blink} />
      <Windows x={52} y={98} cols={4} rows={13} dx={6.5} dy={10} w={3} h={5} seed={5} animClass={styles.blink} />
      <Windows x={89} y={140} cols={5} rows={9} dx={7} dy={10} w={3} h={5} seed={7} animClass={styles.blink} />
      <Windows x={175} y={110} cols={4} rows={12} dx={7} dy={10} w={3} h={5} seed={9} animClass={styles.blink} fill={CY2} />
      <Windows x={213} y={134} cols={3} rows={10} dx={8} dy={10} w={3} h={5} seed={11} animClass={styles.blink} />
      <rect y="222" width="240" height="18" fill={N9} />
      <rect y="222" width="240" height="1" fill={alpha(CY, 0.6)} />
    </>
  ),

  street: (uid) => (
    <>
      <defs>
        <SkyGradient id={`${uid}-sky`} stops={NIGHT} />
        <linearGradient id={`${uid}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N8} />
          <stop offset="1" stopColor={N9} />
        </linearGradient>
        <NeonGlow id={`${uid}-glow`} />
      </defs>
      <rect width="240" height="240" fill={`url(#${uid}-sky)`} />
      <Stars n={18} w={240} h={80} seed={4} />
      <g fill={N8}>
        <rect x="96" y="92" width="14" height="40" />
        <rect x="112" y="80" width="16" height="52" />
        <rect x="130" y="96" width="14" height="36" />
      </g>
      <path d="M0 20 L92 104 L92 168 L0 240Z" fill={N9} />
      <path d="M240 20 L148 104 L148 168 L240 240Z" fill={N9} />
      <path d="M0 240 L92 168 L148 168 L240 240Z" fill={`url(#${uid}-road)`} />
      <g stroke={alpha(PK, 0.35)} strokeWidth="1">
        <line x1="120" y1="170" x2="120" y2="240" strokeDasharray="6 8" />
      </g>
      <g filter={`url(#${uid}-glow)`} fill="none" strokeWidth="2" strokeLinecap="round">
        <path className={styles.flicker} d="M18 70 L62 102 L62 124 L18 98Z" stroke={CY} />
        <circle className={styles.flickerSlow} cx="40" cy="146" r="11" stroke={PK} />
        <path className={styles.flicker} style={{ animationDelay: '0.7s' }} d="M70 128 l14 9 l-14 9" stroke={PE} />
        <path className={styles.flickerSlow} style={{ animationDelay: '1.1s' }} d="M206 56 L206 120" stroke={PK} />
        <path className={styles.flicker} style={{ animationDelay: '0.3s' }} d="M188 92 L162 110 L162 128 L188 112Z" stroke={CY} />
        <circle className={styles.flicker} style={{ animationDelay: '1.6s' }} cx="196" cy="150" r="7" stroke={CY2} />
      </g>
      <g opacity="0.4">
        <rect x="104" y="200" width="6" height="30" fill={alpha(CY, 0.5)} />
        <rect x="132" y="196" width="5" height="34" fill={alpha(PK, 0.5)} />
      </g>
    </>
  ),

  beach: (uid) => (
    <>
      <defs>
        <SkyGradient id={`${uid}-sky`} stops={[[0, N9], [0.35, PU], [0.75, PK], [1, PE]]} />
        <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N6} />
          <stop offset="1" stopColor={N8} />
        </linearGradient>
      </defs>
      <rect width="240" height="160" fill={`url(#${uid}-sky)`} />
      <circle cx="120" cy="160" r="30" fill={PE} opacity="0.9" />
      <rect y="156" width="240" height="40" fill={`url(#${uid}-sea)`} />
      <g fill={PK} opacity="0.6">
        <rect x="100" y="162" width="40" height="1.5" />
        <rect x="106" y="170" width="28" height="1.5" />
        <rect x="112" y="178" width="16" height="1.5" />
      </g>
      <path d="M0 196 Q120 186 240 198 V240 H0Z" fill={mixDark()} />
      <g transform="translate(62 236)">
        <Palm h={170} lean={0.2} swayClass={styles.sway} />
      </g>
      <g transform="translate(182 238)">
        <Palm h={132} lean={-0.22} swayClass={styles.sway} delay={-2.4} />
      </g>
    </>
  ),

  tower: (uid) => (
    <>
      <defs>
        <SkyGradient id={`${uid}-sky`} stops={NIGHT} />
      </defs>
      <rect width="240" height="240" fill={`url(#${uid}-sky)`} />
      <Stars n={22} w={240} h={120} seed={8} />
      <g fill={N9}>
        <rect x="10" y="150" width="46" height="90" />
        <rect x="190" y="140" width="40" height="100" />
      </g>
      <path d="M78 40 L120 26 L162 40 V240 H78Z" fill={N8} />
      <path d="M162 40 L182 50 V240 H162Z" fill={N9} />
      <line x1="120" y1="26" x2="120" y2="8" stroke={N8} strokeWidth="2" />
      <circle cx="120" cy="8" r="2.5" fill={PK} className={styles.beacon} />
      <path d="M78 40 L120 26 L162 40" fill="none" stroke={CY} strokeWidth="1.5" />
      <Windows x={86} y={50} cols={7} rows={18} dx={10.5} dy={10.5} w={5} h={5} seed={21} fill={CY2} animClass={styles.wave} wave />
      <Windows x={16} y={158} cols={4} rows={7} dx={10} dy={11} w={4} h={5} seed={23} lit={0.35} />
      <Windows x={196} y={148} cols={3} rows={8} dx={11} dy={11} w={4} h={5} seed={25} lit={0.35} />
    </>
  ),

  ocean: (uid) => (
    <>
      <defs>
        <SkyGradient id={`${uid}-sky`} stops={SUNSET} />
        <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N8} />
          <stop offset="1" stopColor={N9} />
        </linearGradient>
        <clipPath id={`${uid}-above`}>
          <rect width="240" height="140" />
        </clipPath>
      </defs>
      <rect width="240" height="140" fill={`url(#${uid}-sky)`} />
      <circle cx="120" cy="140" r="46" fill={PE} clipPath={`url(#${uid}-above)`} />
      <rect y="140" width="240" height="100" fill={`url(#${uid}-sea)`} />
      <g className={styles.shimmer}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect
            key={i}
            x={120 - (44 - i * 5)}
            y={146 + i * 11}
            width={(44 - i * 5) * 2}
            height="2"
            rx="1"
            fill={i % 2 ? PK : PE}
            opacity={0.85 - i * 0.08}
            className={styles.ripple}
            style={{ animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </g>
      <g fill={alpha(CY2, 0.25)}>
        <rect x="24" y="170" width="30" height="1" />
        <rect x="186" y="188" width="26" height="1" />
        <rect x="40" y="214" width="22" height="1" />
      </g>
    </>
  ),

  streak: (uid) => (
    <>
      <defs>
        <SkyGradient id={`${uid}-sky`} stops={[[0, N9], [0.7, N8], [1, PU]]} />
        <linearGradient id={`${uid}-streak`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={CY2} stopOpacity="0" />
          <stop offset="0.5" stopColor={WH} stopOpacity="0.9" />
          <stop offset="1" stopColor={CY2} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="240" height="240" fill={`url(#${uid}-sky)`} />
      <Stars n={30} w={240} h={150} seed={13} />
      <g className={styles.streakMove}>
        <rect x="-60" y="96" width="200" height="3" fill={`url(#${uid}-streak)`} transform="rotate(-24 40 97)" />
        <rect x="-40" y="110" width="140" height="1.5" fill={`url(#${uid}-streak)`} opacity="0.6" transform="rotate(-24 30 110)" />
      </g>
      <path d="M0 240 V176 h16 v-20 h14 v28 h18 v-46 h16 v40 h12 v-14 h20 v22 h14 v-58 h18 v52 h14 v-24 h16 v34 h14 v-18 h14 v28 h12 V240Z" fill={N9} />
      <g stroke={CY} strokeWidth="1.2">
        <line x1="48" y1="138" x2="64" y2="138" />
        <line x1="124" y1="126" x2="142" y2="126" stroke={PK} />
      </g>
      <Windows x={52} y={146} cols={2} rows={8} dx={6} dy={9} w={2.5} h={4} seed={31} fill={CY2} lit={0.4} />
      <Windows x={128} y={134} cols={2} rows={10} dx={7} dy={9} w={2.5} h={4} seed={33} lit={0.4} />
    </>
  ),
};

function mixDark() {
  return alpha(N9, 0.95);
}

// ------------------------------------------------------------ backdrop scenes

const BACKDROP: Record<SceneId, (uid: string) => ReactNode | null> = {
  // The Command Center's big scene is the living world itself.
  skyline: () => null,

  street: (uid) => (
    <>
      <defs>
        <NeonGlow id={`${uid}-glow`} />
        <linearGradient id={`${uid}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N8} stopOpacity="0" />
          <stop offset="0.25" stopColor={N9} stopOpacity="0.9" />
          <stop offset="1" stopColor={N9} />
        </linearGradient>
      </defs>
      <path d="M0 0 L330 300 L330 760 L0 900Z" fill={N9} />
      <path d="M1600 0 L1270 300 L1270 760 L1600 900Z" fill={N9} />
      <path d="M0 900 L330 760 L1270 760 L1600 900Z" fill={`url(#${uid}-road)`} />
      <Windows x={40} y={120} cols={5} rows={6} dx={52} dy={70} w={14} h={22} seed={41} lit={0.3} />
      <Windows x={1340} y={140} cols={4} rows={6} dx={56} dy={70} w={14} h={22} seed={43} lit={0.3} fill={CY2} />
      <g filter={`url(#${uid}-glow)`} fill="none" strokeWidth="4" strokeLinecap="round">
        <path className={styles.flicker} d="M60 420 L250 520 L250 600 L60 520Z" stroke={CY} />
        <circle className={styles.flickerSlow} cx="150" cy="700" r="44" stroke={PK} />
        <path className={styles.flicker} style={{ animationDelay: '0.8s' }} d="M270 640 l50 30 l-50 30" stroke={PE} />
        <path className={styles.flickerSlow} style={{ animationDelay: '1.2s' }} d="M1500 300 L1500 560" stroke={PK} />
        <path className={styles.flicker} style={{ animationDelay: '0.4s' }} d="M1450 520 L1300 600 L1300 670 L1450 600Z" stroke={CY} />
        <circle className={styles.flicker} style={{ animationDelay: '1.7s' }} cx="1420" cy="740" r="26" stroke={CY2} />
      </g>
      <g opacity="0.35">
        <rect x="560" y="780" width="18" height="110" fill={alpha(CY, 0.6)} />
        <rect x="1010" y="770" width="16" height="120" fill={alpha(PK, 0.6)} />
      </g>
    </>
  ),

  beach: (uid) => (
    <>
      <defs>
        <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N6} stopOpacity="0.85" />
          <stop offset="1" stopColor={N8} />
        </linearGradient>
      </defs>
      <rect y="690" width="1600" height="110" fill={`url(#${uid}-sea)`} />
      <g fill={PK} opacity="0.5" className={styles.shimmer}>
        <rect className={styles.ripple} x="900" y="705" width="220" height="3" rx="1.5" />
        <rect className={styles.ripple} style={{ animationDelay: '0.4s' }} x="940" y="730" width="140" height="3" rx="1.5" />
        <rect className={styles.ripple} style={{ animationDelay: '0.8s' }} x="970" y="755" width="80" height="3" rx="1.5" />
      </g>
      <path d="M0 790 Q800 760 1600 800 V900 H0Z" fill={N9} />
      <g transform="translate(150 905)">
        <Palm h={760} lean={0.22} swayClass={styles.sway} />
      </g>
      <g transform="translate(1460 905)">
        <Palm h={640} lean={-0.24} swayClass={styles.sway} delay={-2.6} />
      </g>
    </>
  ),

  tower: () => (
    <>
      <path d="M1130 60 L1290 10 L1450 60 V900 H1130Z" fill={N8} />
      <path d="M1450 60 L1530 90 V900 H1450Z" fill={N9} />
      <path d="M1130 60 L1290 10 L1450 60" fill="none" stroke={CY} strokeWidth="3" />
      <Windows x={1150} y={90} cols={8} rows={24} dx={37} dy={34} w={18} h={18} seed={51} fill={CY2} animClass={styles.wave} wave />
    </>
  ),

  ocean: (uid) => (
    <>
      <defs>
        <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N8} stopOpacity="0.92" />
          <stop offset="1" stopColor={N9} />
        </linearGradient>
      </defs>
      <rect y="640" width="1600" height="260" fill={`url(#${uid}-sea)`} />
      <rect y="640" width="1600" height="2" fill={alpha(PE, 0.5)} />
      <g className={styles.shimmer}>
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={1010 - (150 - i * 13)}
            y={656 + i * 24}
            width={(150 - i * 13) * 2}
            height="4"
            rx="2"
            fill={i % 2 ? PK : PE}
            opacity={0.75 - i * 0.06}
            className={styles.ripple}
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </g>
    </>
  ),

  streak: (uid) => (
    <>
      <defs>
        <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={N9} stopOpacity="0.85" />
          <stop offset="0.7" stopColor={N9} stopOpacity="0.15" />
          <stop offset="1" stopColor={N9} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-streak`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={CY2} stopOpacity="0" />
          <stop offset="0.5" stopColor={WH} stopOpacity="0.85" />
          <stop offset="1" stopColor={CY2} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${uid}-dark)`} />
      <Stars n={70} w={1600} h={420} seed={61} size={2} />
      <g className={styles.streakMove}>
        <rect x="-200" y="330" width="1100" height="6" fill={`url(#${uid}-streak)`} transform="rotate(-24 350 333)" />
        <rect x="-100" y="380" width="700" height="2" fill={`url(#${uid}-streak)`} opacity="0.6" transform="rotate(-24 250 381)" />
      </g>
    </>
  ),
};
