'use client';
/**
 * The effect API used across the app (Part 2 wires real data into these).
 * All calls are safe to make at any time; hosts mounted in the cinematic shell react.
 */
import { bus, type MiniMapData, type SoundName, type Tone, type ToastKind } from '@/lib/events';
import { soundEngine } from '@/lib/sound';

let nextId = 1;

/** World windows move gradually to `percent`% lit (0–100). */
export function setCityLights(percent: number) {
  bus.emit('cityLights', Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0)));
}

/** HUD evidence stars, 0–5. */
export function setStars(n: number) {
  bus.emit('stars', Math.max(0, Math.min(5, Math.round(n))));
}

/** HUD radar mini-map. */
export function setMiniMap(data: MiniMapData) {
  bus.emit('minimap', data);
}

/** Cinematic banner, e.g. showBanner('TARGET MET', '6 buyers from 80 visitors', 'success'). */
export function showBanner(title: string, subtitle?: string, tone: Tone = 'neutral') {
  bus.emit('banner', { id: nextId++, title, subtitle, tone });
}

/** Glass toast, top-right, hides after 3s. */
export function toast(message: string, kind: ToastKind = 'info') {
  bus.emit('toast', { id: nextId++, message, kind });
}

/** Level-up toast with particle burst and arpeggio. */
export function levelUp(title: string, detail?: string) {
  bus.emit('levelUp', { id: nextId++, title, detail });
}

/** Play a named UI sound (silent while muted). */
export function sound(name: SoundName) {
  soundEngine.play(name);
}

/** HUD top-left experiment name. */
export function setActiveExperiment(name: string | null) {
  bus.emit('activeExperiment', name);
}
