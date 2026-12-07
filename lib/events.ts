/**
 * Typed client-side event bus behind the effect API (lib/effects.ts).
 * "Sticky" events remember their last value so components that mount later
 * (for example the HUD after the loading screen) start from the current state.
 */
export type WorldMode = 'sunset' | 'night';
export type SoundName = 'tick' | 'select' | 'whoosh' | 'blip' | 'chime' | 'arp';
export type Tone = 'success' | 'warning' | 'neutral';
export type ToastKind = 'info' | 'success' | 'warning';

export type MiniMapPlacement = {
  id: string;
  label: string;
  visitors: number;
  buyers: number;
  status?: 'PENDING' | 'PREPARED' | 'SCHEDULED' | 'PUBLISHED' | 'DECLINED' | 'FAILED' | 'CANCELED' | 'UNCERTAIN';
};
export type MiniMapData = { offer: { label: string }; placements: MiniMapPlacement[] };

export type BannerPayload = { id: number; title: string; subtitle?: string; tone: Tone };
export type ToastPayload = { id: number; message: string; kind: ToastKind };
export type LevelUpPayload = { id: number; title: string; detail?: string };

export type EventMap = {
  cityLights: number;
  stars: number;
  minimap: MiniMapData;
  banner: BannerPayload;
  toast: ToastPayload;
  levelUp: LevelUpPayload;
  activeExperiment: string | null;
  sound: SoundName;
};

const STICKY = new Set<keyof EventMap>(['cityLights', 'stars', 'minimap', 'activeExperiment']);

type Listener<T> = (payload: T) => void;

class EventBus {
  private listeners = new Map<keyof EventMap, Set<Listener<unknown>>>();
  private last = new Map<keyof EventMap, unknown>();

  on<K extends keyof EventMap>(type: K, fn: Listener<EventMap[K]>, replay = true): () => void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn as Listener<unknown>);
    if (replay && STICKY.has(type) && this.last.has(type)) fn(this.last.get(type) as EventMap[K]);
    return () => {
      set?.delete(fn as Listener<unknown>);
    };
  }

  emit<K extends keyof EventMap>(type: K, payload: EventMap[K]) {
    if (STICKY.has(type)) this.last.set(type, payload);
    this.listeners.get(type)?.forEach((fn) => fn(payload));
  }

  current<K extends keyof EventMap>(type: K): EventMap[K] | undefined {
    return this.last.get(type) as EventMap[K] | undefined;
  }
}

export const bus = new EventBus();
