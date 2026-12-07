/**
 * The cinematic world: a layered canvas city drawn every frame.
 *
 * Layers, back to front: sky (drifting gradient) → stars (night) → sun glow / moon haze →
 * far skyline + windows (a few blink) → helicopter light → near skyline + windows + neon
 * roof edges + red tower lights → road + car lights → palms (sway). Grain, vignette and the
 * diagonal light streak are DOM overlays (components/world/Overlays.tsx).
 *
 * Performance: every static silhouette is pre-rendered once (per resize) to an offscreen
 * canvas; each frame only composites those and draws the few moving things. DPR is capped
 * at 1.5 and the loop pauses while the tab is hidden.
 */
import { color, ease, hexToRgb } from '@/lib/tokens';

export type WorldMode = 'sunset' | 'night';
type RGB = [number, number, number];

type Layer = { canvas: HTMLCanvasElement; top: number; height: number };
type Win = { x: number; y: number; w: number; h: number; r: number; lit: RGB; off: RGB };
type Palm = { sprite: HTMLCanvasElement; x: number; baseY: number; height: number; flip: 1 | -1; phase: number; period: number; amp: number };
type Car = { lane: 0 | 1; x: number; speed: number; warm: boolean };
type Heli = { x: number; y: number; vx: number; age: number };

const MARGIN = 28; // px of extra width on each side, so parallax never shows an edge
const PARALLAX_X = 18; // front layers move about 18px, back layers about 2px
const PARALLAX_Y = 6;
const DEPTH = { sky: 0.11, sun: 0.2, far: 0.3, heli: 0.36, near: 0.55, ground: 0.75, palms: 1 } as const;

const C = {
  navy900: hexToRgb(color.navy900),
  navy800: hexToRgb(color.navy800),
  navy600: hexToRgb(color.navy600),
  cyan400: hexToRgb(color.cyan400),
  cyan200: hexToRgb(color.cyan200),
  white: hexToRgb(color.white),
  pink: hexToRgb(color.sunsetPink),
  orange: hexToRgb(color.sunsetOrange),
  peach: hexToRgb(color.sunsetPeach),
  purple: hexToRgb(color.sunsetPurple),
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rgba = (c: RGB, a = 1) => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number, dpr: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * dpr));
  c.height = Math.max(1, Math.ceil(h * dpr));
  const ctx = c.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, ctx };
}

/** Sky colour stops (top → horizon) for each mode. */
const SKY: Record<WorldMode, { at: number; c: RGB }[]> = {
  sunset: [
    { at: 0, c: C.navy900 },
    { at: 0.28, c: mixRgb(C.navy800, C.purple, 0.45) },
    { at: 0.52, c: C.purple },
    { at: 0.72, c: C.pink },
    { at: 0.87, c: C.orange },
    { at: 1, c: C.peach },
  ],
  night: [
    { at: 0, c: C.navy900 },
    { at: 0.28, c: mixRgb(C.navy900, C.navy800, 0.7) },
    { at: 0.52, c: C.navy800 },
    { at: 0.72, c: mixRgb(C.navy800, C.navy600, 0.7) },
    { at: 0.87, c: mixRgb(C.navy600, C.purple, 0.3) },
    { at: 1, c: mixRgb(C.purple, C.pink, 0.22) },
  ],
};

export type WorldOptions = { mode?: WorldMode; lite?: boolean; reducedMotion?: boolean; cityLights?: number };

export class WorldEngine {
  onFrame?: (dtMs: number) => void;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private W = 0;
  private H = 0;
  private dpr = 1;
  private raf = 0;
  private running = false;
  private last = 0;
  private t = 0;

  private modeT = 0;
  private modeAnim: { from: number; to: number; start: number; dur: number } | null = null;
  private lights = 0.35;
  private lightsTarget = 0.35;
  private pointer = { x: 0, y: 0 };
  private pointerTarget = { x: 0, y: 0 };
  private camera = { zoom: 1, pan: 0 };
  private cameraAnim: { start: number; dur: number; from: { zoom: number; pan: number }; resolve: () => void } | null = null;
  private lite = false;
  private reduced = false;

  private horizonY = 0;
  private nearBase = 0;
  private layers: Record<'farSunset' | 'farNight' | 'farWin' | 'nearSunset' | 'nearNight' | 'nearWin' | 'neon' | 'ground' | 'stars', Layer> | null = null;
  private farWindows: Win[] = [];
  private nearWindows: Win[] = [];
  private farLit = 0;
  private nearLit = 0;
  private blinkers: { x: number; y: number; w: number; h: number; phase: number; speed: number; c: RGB }[] = [];
  private redLights: { x: number; y: number; phase: number }[] = [];
  private palms: Palm[] = [];
  private cars: Car[] = [];
  private heli: Heli | null = null;
  private nextHeli = 6;
  private sprites: Record<'warm' | 'red' | 'white' | 'cyan' | 'sun' | 'sunGlow' | 'moon', HTMLCanvasElement> | null = null;
  private sunPos = { x: 0, y: 0, r: 0 };
  private moonPos = { x: 0, y: 0, r: 0 };

  private resizeTimer: ReturnType<typeof setTimeout> | null = null;
  private onResize = () => {
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => this.build(), 120);
  };
  private onVisibility = () => {
    if (document.hidden) this.pause();
    else if (this.running) this.resume();
  };

  constructor(canvas: HTMLCanvasElement, opts: WorldOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.modeT = opts.mode === 'night' ? 1 : 0;
    this.lite = Boolean(opts.lite);
    this.reduced = Boolean(opts.reducedMotion);
    if (typeof opts.cityLights === 'number') this.lights = this.lightsTarget = clamp01(opts.cityLights / 100);
    this.build();
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  // ---------- public API ----------

  start() {
    this.running = true;
    this.resume();
  }

  destroy() {
    this.running = false;
    this.pause();
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    this.cameraAnim?.resolve();
  }

  setMode(mode: WorldMode, immediate = false) {
    const to = mode === 'night' ? 1 : 0;
    if (immediate) {
      this.modeT = to;
      this.modeAnim = null;
      return;
    }
    if ((this.modeAnim?.to ?? this.modeT) === to) return;
    this.modeAnim = { from: this.modeT, to, start: performance.now(), dur: 1200 };
  }

  /** 0–100: share of windows lit. Moves gradually. */
  setCityLights(percent: number) {
    this.lightsTarget = clamp01(percent / 100);
  }

  /** Pointer in -1..1 on both axes (centre = 0). */
  setPointer(nx: number, ny: number) {
    this.pointerTarget = { x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) };
  }

  setLite(lite: boolean) {
    this.lite = lite;
  }

  setReducedMotion(reduced: boolean) {
    this.reduced = reduced;
  }

  /** Loading-screen camera: starts at 1.6× on the left of the skyline, pans right and zooms out to 1×. */
  playIntro(durationMs: number): Promise<void> {
    this.cameraAnim?.resolve();
    if (this.reduced) {
      this.camera = { zoom: 1, pan: 0 };
      return Promise.resolve();
    }
    this.camera = { zoom: 1.6, pan: -90 };
    return new Promise((resolve) => {
      this.cameraAnim = { start: performance.now(), dur: durationMs, from: { ...this.camera }, resolve };
    });
  }

  /** Jump the intro camera to its end (when the loading screen is skipped). */
  finishIntro() {
    if (!this.cameraAnim) return;
    const anim = this.cameraAnim;
    // Ease out quickly from wherever the camera is instead of cutting.
    this.cameraAnim = { start: performance.now(), dur: 500, from: { ...this.camera }, resolve: anim.resolve };
  }

  get cityLights() {
    return Math.round(this.lightsTarget * 100);
  }

  // ---------- loop ----------

  private resume() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private pause() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.running) return;
    const dtMs = Math.min(100, now - this.last);
    this.last = now;
    this.update(now, dtMs / 1000);
    this.draw();
    this.onFrame?.(dtMs);
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(now: number, dt: number) {
    if (!this.reduced) this.t += dt;

    if (this.modeAnim) {
      const p = clamp01((now - this.modeAnim.start) / this.modeAnim.dur);
      this.modeT = lerp(this.modeAnim.from, this.modeAnim.to, ease.inOut(p));
      if (p >= 1) this.modeAnim = null;
    }

    if (this.cameraAnim) {
      const a = this.cameraAnim;
      const p = clamp01((now - a.start) / a.dur);
      const k = ease.inOut(p);
      this.camera = { zoom: lerp(a.from.zoom, 1, k), pan: lerp(a.from.pan, 0, k) };
      if (p >= 1) {
        this.cameraAnim = null;
        this.camera = { zoom: 1, pan: 0 };
        a.resolve();
      }
    }

    const still = this.lite || this.reduced;
    const tx = still ? 0 : this.pointerTarget.x;
    const ty = still ? 0 : this.pointerTarget.y;
    const k = 1 - Math.exp(-dt * 3.2);
    this.pointer.x += (tx - this.pointer.x) * k;
    this.pointer.y += (ty - this.pointer.y) * k;

    // City lights move gradually towards the target (about 30% of all windows per second).
    if (this.lights !== this.lightsTarget) {
      const step = dt * 0.3;
      const diff = this.lightsTarget - this.lights;
      this.lights = Math.abs(diff) <= step ? this.lightsTarget : this.lights + Math.sign(diff) * step;
      this.syncWindows();
    }

    if (!this.lite && !this.reduced) {
      this.updateCars(dt);
      this.updateHeli(dt);
    }
  }

  // ---------- build (on start and resize) ----------

  private build() {
    const W = Math.max(320, window.innerWidth);
    const H = Math.max(320, window.innerHeight);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.canvas.width = Math.ceil(W * dpr);
    this.canvas.height = Math.ceil(H * dpr);
    this.horizonY = H * 0.8;
    this.nearBase = H * 0.865;

    const rand = rng(1983);
    this.sprites = this.buildSprites(H);
    this.sunPos = { x: W * 0.63, y: this.horizonY - H * 0.035, r: H * 0.115 };
    this.moonPos = { x: W * 0.8, y: H * 0.17, r: H * 0.028 };

    const stars = this.buildStars(rand);
    const far = this.buildFar(rand);
    const near = this.buildNear(rand);
    const ground = this.buildGround();
    this.layers = { ...far, ...near, ground, stars };
    this.palms = this.buildPalms();
    this.cars = this.buildCars(rand);
    this.farLit = 0;
    this.nearLit = 0;
    this.syncWindows(true);
  }

  private buildSprites(H: number) {
    const glow = (c: RGB, size = 32) => {
      const { c: cv, ctx } = makeCanvas(size, size, 1);
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, rgba(mixRgb(c, C.white, 0.6), 1));
      g.addColorStop(0.25, rgba(c, 0.8));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      return cv;
    };

    // Retro sun: peach to pink disc with horizontal cuts in the lower half.
    const r = H * 0.115;
    const { c: sun, ctx: sctx } = makeCanvas(r * 2, r * 2, this.dpr);
    const sg = sctx.createLinearGradient(0, 0, 0, r * 2);
    sg.addColorStop(0, rgba(C.peach));
    sg.addColorStop(0.55, rgba(C.orange));
    sg.addColorStop(1, rgba(C.pink));
    sctx.fillStyle = sg;
    sctx.beginPath();
    sctx.arc(r, r, r, 0, Math.PI * 2);
    sctx.fill();
    sctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) {
      const y = r * (1.05 + i * 0.16);
      const h = r * (0.025 + i * 0.012);
      sctx.fillRect(0, y, r * 2, h);
    }

    const glowR = H * 0.55;
    const { c: sunGlow, ctx: gctx } = makeCanvas(glowR * 2, glowR * 2, 0.5);
    const gg = gctx.createRadialGradient(glowR, glowR, 0, glowR, glowR, glowR);
    gg.addColorStop(0, rgba(C.peach, 0.55));
    gg.addColorStop(0.35, rgba(C.pink, 0.22));
    gg.addColorStop(1, rgba(C.pink, 0));
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, glowR * 2, glowR * 2);

    // Moon with haze.
    const mR = H * 0.2;
    const { c: moon, ctx: mctx } = makeCanvas(mR * 2, mR * 2, 0.75);
    const mg = mctx.createRadialGradient(mR, mR, 0, mR, mR, mR);
    mg.addColorStop(0, rgba(C.cyan200, 0.22));
    mg.addColorStop(0.3, rgba(C.cyan200, 0.07));
    mg.addColorStop(1, rgba(C.cyan200, 0));
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, mR * 2, mR * 2);
    mctx.fillStyle = rgba(mixRgb(C.white, C.cyan200, 0.25), 0.95);
    mctx.beginPath();
    mctx.arc(mR, mR, H * 0.028, 0, Math.PI * 2);
    mctx.fill();

    return {
      warm: glow(C.peach),
      red: glow(C.pink),
      white: glow(C.white),
      cyan: glow(C.cyan400),
      sun,
      sunGlow,
      moon,
    };
  }

  private buildStars(rand: () => number): Layer {
    const { W, H } = this;
    const top = 0;
    const height = H * 0.6;
    const { c, ctx } = makeCanvas(W + MARGIN * 2, height, this.dpr);
    for (let i = 0; i < 160; i++) {
      const x = rand() * (W + MARGIN * 2);
      const y = Math.pow(rand(), 1.4) * height;
      const s = 0.5 + rand() * 1.1;
      ctx.fillStyle = rgba(rand() > 0.8 ? C.cyan200 : C.white, 0.25 + rand() * 0.6);
      ctx.fillRect(x, y, s, s);
    }
    return { canvas: c, top, height };
  }

  private buildFar(rand: () => number) {
    const { W, H } = this;
    const top = H * 0.4;
    const height = this.nearBase - top;
    const width = W + MARGIN * 2;
    const sunsetC = mixRgb(C.navy800, C.purple, 0.42);
    const nightC = mixRgb(C.navy800, C.navy600, 0.45);
    const shapes: { x: number; y: number; w: number; h: number; spire?: boolean }[] = [];

    // Continuous low-rise base, then towers of varied height on top.
    shapes.push({ x: 0, y: H * 0.79 - top, w: width, h: height });
    let x = -H * 0.02;
    while (x < width) {
      const w = H * (0.028 + rand() * 0.05);
      const centreBias = 1 - Math.abs((x / width) * 2 - 1.1) * 0.35;
      const h = H * (0.05 + rand() * 0.21) * centreBias;
      shapes.push({ x, y: H * 0.8 - h - top, w, h: h + H * 0.1, spire: rand() > 0.86 });
      x += w * (0.75 + rand() * 0.4);
    }

    const paint = (c: RGB) => {
      const { c: cv, ctx } = makeCanvas(width, height, this.dpr);
      ctx.fillStyle = rgba(c);
      for (const s of shapes) {
        ctx.fillRect(s.x, s.y, s.w, s.h);
        if (s.spire) {
          ctx.fillRect(s.x + s.w * 0.42, s.y - H * 0.04, s.w * 0.16, H * 0.04);
          ctx.fillRect(s.x + s.w * 0.49, s.y - H * 0.07, Math.max(1, s.w * 0.03), H * 0.03);
        }
      }
      return cv;
    };

    // Windows: small cells on every tower.
    const wins: Win[] = [];
    const cellW = 5;
    const cellH = 7;
    const palette = (): RGB => {
      const p = rand();
      return p < 0.68 ? C.peach : p < 0.83 ? C.white : p < 0.94 ? C.cyan200 : C.pink;
    };
    for (const s of shapes.slice(1)) {
      if (s.w < 14) continue;
      const cols = Math.floor((s.w - 4) / cellW);
      const rows = Math.floor((H * 0.8 - top - s.y - 6) / cellH);
      const stripe = rand() > 0.7;
      for (let r = 0; r < rows; r++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          if (stripe && cIdx % 3 === 1) continue;
          wins.push({
            x: s.x + 3 + cIdx * cellW,
            y: s.y + 5 + r * cellH,
            w: 2,
            h: 3,
            r: rand(),
            lit: palette(),
            off: mixRgb(sunsetC, C.navy900, 0.25),
          });
        }
      }
    }
    wins.sort((a, b) => a.r - b.r);
    this.farWindows = wins;

    const { c: winCanvas, ctx: wctx } = makeCanvas(width, height, this.dpr);
    for (const w of wins) {
      wctx.fillStyle = rgba(w.off);
      wctx.fillRect(w.x, w.y, w.w, w.h);
    }

    // A handful of windows that blink slowly on their own.
    this.blinkers = Array.from({ length: 14 }, () => {
      const w = wins[Math.floor(rand() * wins.length)];
      return { x: w.x - MARGIN, y: w.y + top, w: w.w, h: w.h, phase: rand() * Math.PI * 2, speed: 0.25 + rand() * 0.5, c: w.lit };
    });

    return {
      farSunset: { canvas: paint(sunsetC), top, height },
      farNight: { canvas: paint(nightC), top, height },
      farWin: { canvas: winCanvas, top, height },
    };
  }

  private buildNear(rand: () => number) {
    const { W, H } = this;
    const top = H * 0.22;
    const height = this.nearBase - top;
    const width = W + MARGIN * 2;
    const sunsetC = mixRgb(C.navy900, C.navy800, 0.55);
    const nightC = C.navy900;
    type Tower = { x: number; w: number; h: number; crown: 'flat' | 'step' | 'slant' | 'antenna'; neon: RGB | null };
    const towers: Tower[] = [];
    let x = -H * 0.03;
    while (x < width) {
      const w = H * (0.055 + rand() * 0.075);
      const edge = Math.min(x, width - x) / width; // shorter at the far edges, where the palms are
      const tall = rand() > 0.82;
      const h = H * (tall ? 0.38 + rand() * 0.2 : 0.12 + rand() * 0.24) * (0.75 + Math.min(edge * 2.2, 0.25) + 0.05);
      const crowns: Tower['crown'][] = ['flat', 'step', 'slant', 'antenna'];
      const crown = crowns[Math.floor(rand() * crowns.length)];
      const neon = rand() > 0.55 ? (rand() > 0.42 ? C.cyan400 : C.pink) : null;
      towers.push({ x, w, h, crown, neon });
      x += w + H * (rand() > 0.6 ? 0.012 + rand() * 0.03 : 0);
    }

    const local = (y: number) => y - top;
    const paint = (c: RGB) => {
      const { c: cv, ctx } = makeCanvas(width, height, this.dpr);
      ctx.fillStyle = rgba(c);
      for (const t of towers) {
        const y = local(this.nearBase - t.h);
        ctx.fillRect(t.x, y, t.w, t.h + 2);
        if (t.crown === 'step') ctx.fillRect(t.x + t.w * 0.18, y - H * 0.025, t.w * 0.64, H * 0.026);
        if (t.crown === 'slant') {
          ctx.beginPath();
          ctx.moveTo(t.x, y + 1);
          ctx.lineTo(t.x + t.w, y - H * 0.035);
          ctx.lineTo(t.x + t.w, y + 1);
          ctx.closePath();
          ctx.fill();
        }
        if (t.crown === 'antenna') ctx.fillRect(t.x + t.w * 0.5 - 1, y - H * 0.06, 2, H * 0.06);
      }
      return cv;
    };

    // Neon roof edges (cyan and pink), glowing.
    const { c: neon, ctx: nctx } = makeCanvas(width, height, this.dpr);
    nctx.lineCap = 'round';
    for (const t of towers) {
      if (!t.neon) continue;
      const y = local(this.nearBase - t.h);
      nctx.strokeStyle = rgba(t.neon, 0.95);
      nctx.shadowColor = rgba(t.neon, 0.9);
      nctx.shadowBlur = 10;
      nctx.lineWidth = 1.6;
      nctx.beginPath();
      if (t.crown === 'slant') {
        nctx.moveTo(t.x + 1, y);
        nctx.lineTo(t.x + t.w - 1, y - H * 0.035 + 1);
      } else if (t.crown === 'step') {
        nctx.moveTo(t.x + t.w * 0.18, y - H * 0.025);
        nctx.lineTo(t.x + t.w * 0.82, y - H * 0.025);
      } else {
        nctx.moveTo(t.x + 1, y);
        nctx.lineTo(t.x + t.w - 1, y);
      }
      nctx.stroke();
      // A short vertical accent down one edge on some towers.
      if (t.w > H * 0.09) {
        nctx.globalAlpha = 0.55;
        nctx.beginPath();
        nctx.moveTo(t.x + t.w - 1, y + 2);
        nctx.lineTo(t.x + t.w - 1, y + t.h * 0.35);
        nctx.stroke();
        nctx.globalAlpha = 1;
      }
    }

    // Red lights on the tallest tops.
    const tallest = [...towers].sort((a, b) => b.h - a.h).slice(0, 4);
    this.redLights = tallest.map((t, i) => ({
      x: t.x + t.w / 2 - MARGIN,
      y: this.nearBase - t.h - (t.crown === 'antenna' ? H * 0.06 : t.crown === 'step' ? H * 0.025 : t.crown === 'slant' ? H * 0.035 : 0) - 2,
      phase: i * 0.9,
    }));

    // Windows: bigger cells, in grids with a few dark floors.
    const wins: Win[] = [];
    const cellW = 8;
    const cellH = 11;
    for (const t of towers) {
      const y0 = local(this.nearBase - t.h);
      const cols = Math.floor((t.w - 8) / cellW);
      const rows = Math.floor((t.h - 14) / cellH);
      const lit: RGB = rand() > 0.75 ? C.cyan200 : rand() > 0.85 ? C.pink : C.peach;
      for (let r = 0; r < rows; r++) {
        if (rand() > 0.92) continue;
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          wins.push({ x: t.x + 5 + cIdx * cellW, y: y0 + 9 + r * cellH, w: 3, h: 5, r: rand(), lit: rand() > 0.85 ? C.white : lit, off: mixRgb(sunsetC, C.navy800, 0.5) });
        }
      }
    }
    wins.sort((a, b) => a.r - b.r);
    this.nearWindows = wins;
    const { c: winCanvas, ctx: wctx } = makeCanvas(width, height, this.dpr);
    for (const w of wins) {
      wctx.fillStyle = rgba(w.off);
      wctx.fillRect(w.x, w.y, w.w, w.h);
    }

    return {
      nearSunset: { canvas: paint(sunsetC), top, height },
      nearNight: { canvas: paint(nightC), top, height },
      nearWin: { canvas: winCanvas, top, height },
      neon: { canvas: neon, top, height },
    };
  }

  private buildGround(): Layer {
    const { W, H } = this;
    const top = this.nearBase;
    const height = H - top + 12;
    const width = W + MARGIN * 2;
    const { c, ctx } = makeCanvas(width, height, this.dpr);
    ctx.fillStyle = rgba(C.navy900);
    ctx.fillRect(0, 0, width, height);
    // City glow reflecting on the wet road.
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, rgba(C.pink, 0.16));
    g.addColorStop(0.35, rgba(C.purple, 0.08));
    g.addColorStop(1, rgba(C.navy900, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // Kerb line and lane markings.
    ctx.fillStyle = rgba(C.cyan400, 0.35);
    ctx.fillRect(0, 0, width, 1);
    ctx.fillStyle = rgba(C.white, 0.08);
    for (let x = 0; x < width; x += 46) ctx.fillRect(x, (H - top) * 0.56, 22, 1.5);
    return { canvas: c, top, height };
  }

  private buildPalm(height: number, lean: number, seed: number) {
    const rand = rng(seed);
    const w = height * 0.95;
    const { c, ctx } = makeCanvas(w, height, this.dpr);
    const baseX = w / 2;
    const crown = { x: baseX + lean * height, y: height * 0.2 };
    ctx.fillStyle = rgba(C.navy900);
    ctx.strokeStyle = rgba(C.navy900);

    // Trunk: a tapered curve from the base to the crown.
    const ctrl = { x: baseX + lean * height * 0.15, y: height * 0.55 };
    const steps = 30;
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (1 - t) * (1 - t) * baseX + 2 * (1 - t) * t * ctrl.x + t * t * crown.x;
      const y = (1 - t) * (1 - t) * height + 2 * (1 - t) * t * ctrl.y + t * t * crown.y;
      const half = lerp(height * 0.028, height * 0.011, t);
      left.push([x - half, y]);
      right.push([x + half, y]);
    }
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    left.forEach(([x, y]) => ctx.lineTo(x, y));
    right.reverse().forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fill();

    // Fronds: curved, tapered leaves with leaflets.
    const fronds = 9;
    for (let i = 0; i < fronds; i++) {
      const a = lerp(-Math.PI * 1.04, Math.PI * 0.04, i / (fronds - 1)) + (rand() - 0.5) * 0.25;
      const len = height * (0.24 + rand() * 0.12);
      const droop = height * (0.1 + rand() * 0.1);
      const end = { x: crown.x + Math.cos(a) * len, y: crown.y + Math.sin(a) * len * 0.55 + droop };
      const mid = { x: crown.x + Math.cos(a) * len * 0.55, y: crown.y + Math.sin(a) * len * 0.55 - height * 0.04 };
      const pts: [number, number][] = [];
      for (let s = 0; s <= 16; s++) {
        const t = s / 16;
        pts.push([
          (1 - t) * (1 - t) * crown.x + 2 * (1 - t) * t * mid.x + t * t * end.x,
          (1 - t) * (1 - t) * crown.y + 2 * (1 - t) * t * mid.y + t * t * end.y,
        ]);
      }
      // Spine.
      ctx.lineWidth = height * 0.008;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
      // Leaflets hanging from the spine.
      ctx.lineWidth = height * 0.0045;
      for (let s = 2; s < pts.length; s++) {
        const [x, y] = pts[s];
        const t = s / pts.length;
        const l = height * 0.06 * (1 - t * 0.6);
        const dir = Math.atan2(pts[s][1] - pts[s - 1][1], pts[s][0] - pts[s - 1][0]);
        for (const side of [-1, 1]) {
          const la = dir + side * 0.9 + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + Math.cos(la) * l * 0.6, y + Math.sin(la) * l * 0.3, x + Math.cos(la) * l, y + Math.abs(Math.sin(la)) * l + l * 0.35);
          ctx.stroke();
        }
      }
    }
    // Coconuts.
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(crown.x + (i - 1) * height * 0.014, crown.y + height * 0.02, height * 0.011, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  private buildPalms(): Palm[] {
    const { W, H } = this;
    // Palms scale with the smaller of height and width, so narrow screens are not swamped.
    const s = Math.min(H, W * 0.72);
    const big = this.buildPalm(s * 0.72, 0.16, 7);
    const mid = this.buildPalm(s * 0.52, -0.12, 11);
    const tall = this.buildPalm(s * 0.64, -0.18, 23);
    return [
      { sprite: big, x: W * 0.03, baseY: H + 6, height: s * 0.72, flip: 1, phase: 0, period: 7, amp: 1.6 },
      { sprite: mid, x: W * 0.1, baseY: H + 10, height: s * 0.52, flip: 1, phase: 2.1, period: 6.2, amp: 1.2 },
      { sprite: tall, x: W * 0.965, baseY: H + 6, height: s * 0.64, flip: 1, phase: 4.2, period: 7.8, amp: 1.8 },
      { sprite: mid, x: W * 0.9, baseY: H + 14, height: s * 0.42, flip: -1, phase: 1.1, period: 6.6, amp: 1 },
    ];
  }

  private buildCars(rand: () => number): Car[] {
    const cars: Car[] = [];
    const width = this.W + MARGIN * 2;
    for (let i = 0; i < 9; i++) cars.push({ lane: 0, x: rand() * width, speed: 40 + rand() * 50, warm: true });
    for (let i = 0; i < 8; i++) cars.push({ lane: 1, x: rand() * width, speed: 35 + rand() * 45, warm: false });
    return cars;
  }

  /** Lights or darkens windows so the lit share matches `this.lights`. Incremental. */
  private syncWindows(force = false) {
    if (!this.layers) return;
    const update = (wins: Win[], layer: Layer, current: number) => {
      const target = Math.round(this.lights * wins.length);
      if (!force && target === current) return current;
      const ctx = layer.canvas.getContext('2d')!;
      if (force) {
        for (let i = 0; i < wins.length; i++) {
          const w = wins[i];
          ctx.fillStyle = rgba(i < target ? w.lit : w.off, i < target ? 0.92 : 1);
          ctx.fillRect(w.x, w.y, w.w, w.h);
        }
        return target;
      }
      const lo = Math.min(current, target);
      const hi = Math.max(current, target);
      for (let i = lo; i < hi; i++) {
        const w = wins[i];
        const on = i < target;
        ctx.clearRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = rgba(on ? w.lit : w.off, on ? 0.92 : 1);
        ctx.fillRect(w.x, w.y, w.w, w.h);
      }
      return target;
    };
    this.farLit = update(this.farWindows, this.layers.farWin, force ? 0 : this.farLit);
    this.nearLit = update(this.nearWindows, this.layers.nearWin, force ? 0 : this.nearLit);
  }

  private updateCars(dt: number) {
    const width = this.W + MARGIN * 2;
    for (const car of this.cars) {
      car.x += (car.lane === 0 ? 1 : -1) * car.speed * dt;
      if (car.x > width + 20) car.x = -20;
      if (car.x < -20) car.x = width + 20;
    }
  }

  private updateHeli(dt: number) {
    if (!this.heli) {
      this.nextHeli -= dt;
      if (this.nextHeli <= 0) {
        const fromLeft = Math.random() > 0.5;
        const speed = (this.W + 200) / (14 + Math.random() * 6);
        this.heli = { x: fromLeft ? -100 : this.W + 100, y: this.H * (0.14 + Math.random() * 0.16), vx: fromLeft ? speed : -speed, age: 0 };
      }
      return;
    }
    this.heli.x += this.heli.vx * dt;
    this.heli.age += dt;
    if (this.heli.x < -140 || this.heli.x > this.W + 140) {
      this.heli = null;
      this.nextHeli = 20 + Math.random() * 20;
    }
  }

  // ---------- draw ----------

  /** Camera + parallax transform for a layer at `depth` (0 = sky, 1 = front). */
  private cam(depth: number) {
    const { dpr, H } = this;
    const z = this.camera.zoom;
    const px = this.pointer.x * PARALLAX_X * depth + this.camera.pan * depth;
    const py = this.pointer.y * PARALLAX_Y * depth;
    const oy = H * 0.72;
    this.ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (px * z), dpr * (oy * (1 - z) + py * z));
  }

  private drawLayer(layer: Layer, depth: number, alphaValue = 1) {
    if (alphaValue <= 0.003) return;
    this.cam(depth);
    this.ctx.globalAlpha = alphaValue;
    this.ctx.drawImage(layer.canvas, -MARGIN, layer.top, this.W + MARGIN * 2, layer.height);
    this.ctx.globalAlpha = 1;
  }

  private draw() {
    const { ctx, W, H, dpr, t } = this;
    const L = this.layers;
    const S = this.sprites;
    if (!L || !S) return;
    const m = this.modeT;

    // 1. Sky: interpolated between modes, stops drift slowly over ~30s.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const drift = Math.sin((t / 30) * Math.PI * 2);
    const sky = ctx.createLinearGradient(0, 0, 0, this.horizonY);
    SKY.sunset.forEach((stop, i) => {
      const at = clamp01(stop.at + (i > 0 && i < SKY.sunset.length - 1 ? drift * 0.025 : 0));
      sky.addColorStop(at, rgba(mixRgb(stop.c, SKY.night[i].c, m)));
    });
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, this.horizonY + 1);
    ctx.fillStyle = rgba(C.navy900);
    ctx.fillRect(0, this.horizonY, W, H - this.horizonY);

    // Stars fade in at night.
    this.drawLayer(L.stars, DEPTH.sky, m * 0.9);

    // 2. Sun glow (sunset) or moon haze (night). The sun sinks as night falls.
    if (m < 0.999) {
      this.cam(DEPTH.sun);
      const sink = m * this.sunPos.r * 1.2;
      ctx.globalAlpha = 1 - m;
      const gw = S.sunGlow.width * 2;
      ctx.drawImage(S.sunGlow, this.sunPos.x - gw / 2, this.sunPos.y - gw / 2 + sink, gw, gw);
      const d = this.sunPos.r * 2;
      ctx.drawImage(S.sun, this.sunPos.x - d / 2, this.sunPos.y - d / 2 + sink, d, d);
      ctx.globalAlpha = 1;
    }
    if (m > 0.001) {
      this.cam(DEPTH.sun);
      ctx.globalAlpha = m;
      const md = H * 0.4;
      ctx.drawImage(S.moon, this.moonPos.x - md / 2, this.moonPos.y - md / 2, md, md);
      ctx.globalAlpha = 1;
    }

    // 3. Far skyline with windows; a few blink slowly.
    this.drawLayer(L.farSunset, DEPTH.far);
    this.drawLayer(L.farNight, DEPTH.far, m);
    this.drawLayer(L.farWin, DEPTH.far, lerp(0.6, 1, m));
    if (!this.reduced) {
      this.cam(DEPTH.far);
      for (const b of this.blinkers) {
        const a = Math.max(0, Math.sin(t * b.speed + b.phase));
        if (a < 0.02) continue;
        ctx.fillStyle = rgba(b.c, a * lerp(0.7, 1, m));
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }
    }

    // Helicopter light crossing the sky (ambient life).
    if (this.heli && !this.lite) {
      this.cam(DEPTH.heli);
      const { x, y, age } = this.heli;
      const beam = ctx.createLinearGradient(x, y, x, y + H * 0.35);
      beam.addColorStop(0, rgba(C.white, 0.1 * (0.4 + m * 0.6)));
      beam.addColorStop(1, rgba(C.white, 0));
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.lineTo(x + 2, y);
      ctx.lineTo(x + H * 0.05, y + H * 0.35);
      ctx.lineTo(x - H * 0.05, y + H * 0.35);
      ctx.closePath();
      ctx.fill();
      const blink = Math.sin(age * 9) > 0.6;
      ctx.drawImage(S.white, x - 5, y - 5, 10, 10);
      if (blink) ctx.drawImage(S.red, x - 10, y - 9, 12, 12);
    }

    // 4. Near skyline, windows, neon roof edges, red tower lights.
    this.drawLayer(L.nearSunset, DEPTH.near);
    this.drawLayer(L.nearNight, DEPTH.near, m);
    this.drawLayer(L.nearWin, DEPTH.near, lerp(0.55, 1, m));
    const flicker = this.reduced ? 1 : 0.94 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
    this.drawLayer(L.neon, DEPTH.near, lerp(0.5, 1, m) * flicker);
    this.cam(DEPTH.near);
    for (const r of this.redLights) {
      const on = this.reduced ? 0.8 : 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.6 + r.phase)) ** 3;
      ctx.globalAlpha = on;
      ctx.drawImage(S.red, r.x - 7, r.y - 7, 14, 14);
    }
    ctx.globalAlpha = 1;

    // Road and car lights (ambient life).
    this.drawLayer(L.ground, DEPTH.ground);
    if (!this.lite && !this.reduced) {
      this.cam(DEPTH.ground);
      const laneY = [this.nearBase + (H - this.nearBase) * 0.38, this.nearBase + (H - this.nearBase) * 0.68];
      for (const car of this.cars) {
        const y = laneY[car.lane];
        const sprite = car.warm ? S.warm : S.red;
        const s = car.lane === 0 ? 9 : 11;
        const x = car.x - MARGIN;
        ctx.drawImage(sprite, x - s / 2, y - s / 2, s, s);
        ctx.drawImage(sprite, x + 7 - s / 2, y - s / 2, s, s);
      }
    }

    // 5. Palms swaying 1–2° over 6–8s, out of phase.
    for (const p of this.palms) {
      this.cam(DEPTH.palms);
      const angle = this.reduced ? 0 : ((p.amp * Math.PI) / 180) * Math.sin((t / p.period) * Math.PI * 2 + p.phase);
      ctx.translate(p.x, p.baseY);
      ctx.rotate(angle);
      ctx.scale(p.flip, 1);
      const w = p.height * 0.95;
      ctx.drawImage(p.sprite, -w / 2, -p.height, w, p.height);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}
