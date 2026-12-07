'use client';
import type { SoundName } from '@/lib/events';

/**
 * Synthesized UI sounds (Web Audio API, cinematic skin only). No audio files.
 *
 * One AudioContext, created and resumed on the first user gesture (pointer, key or touch).
 * Starts muted; master volume defaults to 0.15. `tick` is throttled to once per 60ms.
 * Each voice is a pure function of (context, output, start time), so the same code
 * plays live and renders offline for tests (`renderSound`).
 */

type Fx = { ctx: BaseAudioContext; out: AudioNode; reverb: AudioNode; noise: AudioBuffer };

const TICK_GAP_MS = 60;
const REVERB_SECONDS = 2.2;

/** Gain envelope: fast attack to `peak`, exponential decay to silence. */
function envelope(g: GainNode, t: number, attack: number, peak: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

/** One oscillator note through its own envelope. Returns the note's end time. */
function note(
  fx: Fx,
  t: number,
  freq: number,
  opts: { type?: OscillatorType; attack?: number; peak: number; decay: number; glideTo?: number; send?: number },
): number {
  const { ctx, out, reverb } = fx;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(opts.glideTo, t + (opts.attack ?? 0.005) + opts.decay * 0.6);
  envelope(g, t, opts.attack ?? 0.005, opts.peak, opts.decay);
  osc.connect(g);
  g.connect(out);
  if (opts.send) {
    const s = ctx.createGain();
    s.gain.value = opts.send;
    g.connect(s);
    s.connect(reverb);
  }
  const end = t + (opts.attack ?? 0.005) + opts.decay + 0.05;
  osc.start(t);
  osc.stop(end);
  return end;
}

const voices: Record<SoundName, (fx: Fx, t: number) => number> = {
  // Hover / focus: very soft, short and high.
  tick: (fx, t) => note(fx, t, 2600, { type: 'sine', attack: 0.002, peak: 0.16, decay: 0.035, glideTo: 2100 }),

  // Open / confirm: a deeper soft click (a falling triangle plus a tiny noise transient).
  select: (fx, t) => {
    const { ctx, out, noise } = fx;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    const g = ctx.createGain();
    envelope(g, t, 0.001, 0.12, 0.03);
    src.connect(lp);
    lp.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + 0.06);
    return note(fx, t, 520, { type: 'triangle', attack: 0.004, peak: 0.5, decay: 0.12, glideTo: 280 });
  },

  // Zoom: an airy band-passed noise sweep that pans across the stereo field.
  whoosh: (fx, t) => {
    const { ctx, out, noise } = fx;
    const dur = 0.7;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(700, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    let tail: AudioNode = g;
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(-0.6, t);
      pan.pan.linearRampToValueAtTime(0.6, t + dur);
      g.connect(pan);
      tail = pan;
    }
    tail.connect(out);
    src.start(t);
    src.stop(t + dur + 0.05);
    return t + dur + 0.05;
  },

  // Stars change: two quick light blips.
  blip: (fx, t) => {
    note(fx, t, 1320, { type: 'sine', attack: 0.003, peak: 0.32, decay: 0.07 });
    return note(fx, t + 0.09, 1760, { type: 'sine', attack: 0.003, peak: 0.32, decay: 0.09 });
  },

  // Banner: three rising notes with a convolution reverb tail.
  chime: (fx, t) => {
    let end = t;
    [1046.5, 1318.5, 1568].forEach((f, i) => {
      const at = t + i * 0.12;
      note(fx, at, f * 2, { type: 'triangle', attack: 0.004, peak: 0.06, decay: 0.5, send: 0.6 });
      end = Math.max(end, note(fx, at, f, { type: 'sine', attack: 0.006, peak: 0.3, decay: 0.9, send: 0.7 }));
    });
    return end + REVERB_SECONDS;
  },

  // Level up: a quick sparkly major arpeggio over two octaves.
  arp: (fx, t) => {
    let end = t;
    [880, 1108.7, 1318.5, 1760, 2217.5, 2637].forEach((f, i) => {
      const at = t + i * 0.055;
      note(fx, at, f * 1.003, { type: 'sine', attack: 0.003, peak: 0.08, decay: 0.3, send: 0.5 });
      end = Math.max(end, note(fx, at, f, { type: 'triangle', attack: 0.003, peak: 0.22, decay: 0.28, send: 0.5 }));
    });
    return end + REVERB_SECONDS;
  },
};

function makeNoise(ctx: BaseAudioContext): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** A synthetic room: decaying stereo noise as the convolver's impulse response. */
function makeReverb(ctx: BaseAudioContext, out: AudioNode): AudioNode {
  const len = Math.floor(ctx.sampleRate * REVERB_SECONDS);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.8;
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  conv.connect(wet);
  wet.connect(out);
  return conv;
}

function buildFx(ctx: BaseAudioContext, out: AudioNode): Fx {
  return { ctx, out, reverb: makeReverb(ctx, out), noise: makeNoise(ctx) };
}

class SoundEngine {
  muted = true;
  volume = 0.15;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private fx: Fx | null = null;
  private lastTick = 0;
  private unlockInstalled = false;
  /** How often each sound was played (for checks in the console and in tests). */
  readonly played: Record<SoundName, number> = { tick: 0, select: 0, whoosh: 0, blip: 0, chime: 0, arp: 0 };

  setMuted(m: boolean) {
    this.muted = m;
    this.applyGain();
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.15));
    this.applyGain();
  }

  get state(): AudioContextState | 'none' {
    return this.ctx?.state ?? 'none';
  }

  /** Listen for the first gesture once; the context is only created inside a gesture. */
  installUnlock() {
    if (this.unlockInstalled || typeof window === 'undefined') return;
    this.unlockInstalled = true;
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const handler = () => {
      this.unlock();
      if (this.ctx?.state === 'running') events.forEach((e) => window.removeEventListener(e, handler, true));
    };
    events.forEach((e) => window.addEventListener(e, handler, true));
  }

  /** Create (first time) and resume the AudioContext. Call from a user gesture. */
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.fx = buildFx(this.ctx, this.master);
      this.applyGain();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
  }

  play(name: SoundName) {
    if (this.muted || !this.ctx || !this.fx || this.ctx.state === 'closed') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (name === 'tick') {
      const now = performance.now();
      if (now - this.lastTick < TICK_GAP_MS) return;
      this.lastTick = now;
    }
    try {
      voices[name](this.fx, this.ctx.currentTime + 0.005);
      this.played[name] += 1;
    } catch {
      // A sound must never break the interface.
    }
  }

  private applyGain() {
    if (!this.master || !this.ctx) return;
    const target = this.muted ? 0 : this.volume;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }
}

export const soundEngine = new SoundEngine();

/**
 * Render one sound offline (no speakers) and measure it. Used by tests to check that
 * every sound is audible, short enough and never clips at the default volume.
 */
export async function renderSound(name: SoundName, volume = 0.15): Promise<{ peak: number; rms: number; seconds: number }> {
  const sampleRate = 44100;
  const seconds = name === 'chime' || name === 'arp' ? 3.4 : 1;
  const ctx = new OfflineAudioContext(2, Math.ceil(sampleRate * seconds), sampleRate);
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  voices[name](buildFx(ctx, master), 0);
  const buf = await ctx.startRendering();
  let peak = 0;
  let sum = 0;
  let last = 0;
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
    if (a > 0.0005) last = i;
    sum += data[i] * data[i];
  }
  return { peak, rms: Math.sqrt(sum / data.length), seconds: last / sampleRate };
}
