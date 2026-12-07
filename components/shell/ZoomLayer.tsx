'use client';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { motion, radius } from '@/lib/tokens';
import type { SceneId } from '@/lib/routes';
import { SceneArt } from '@/components/world/scenes';
import styles from './ZoomLayer.module.css';

const SCENES: SceneId[] = ['skyline', 'street', 'beach', 'tower', 'ocean', 'streak'];

export type ZoomApi = {
  /** FLIP: the tile scene grows from the tile's rect to full screen (700ms). */
  grow(from: DOMRect | null, scene: SceneId): Promise<void>;
  /** Fade the full-screen scene in over the current page (used before going home). */
  cover(scene: SceneId, ms: number): Promise<void>;
  /** Show the full-screen scene at once (browser Back, before the first paint). */
  showNow(scene: SceneId): void;
  /** Reverse FLIP: shrink the full-screen scene into the tile's rect, then hide. */
  shrink(to: DOMRect | null): Promise<void>;
  /** Fade the full-screen scene out into the world and section backdrop. */
  dissolve(ms?: number): Promise<void>;
  isCovering(): boolean;
};

type Geometry = { transform: string; clip: string };

function geometry(rect: DOMRect | null): Geometry {
  const W = window.innerWidth;
  const H = window.innerHeight;
  if (!rect) return { transform: 'translate(0px, 0px) scale(1)', clip: 'inset(0px 0px 0px 0px round 0px)' };
  const S = Math.max(W, H);
  const s = rect.width / S;
  const tx = rect.left + rect.width / 2 - W / 2;
  const ty = rect.top + rect.height / 2 - H / 2;
  // The focused tile is drawn at 1.15×, so its corner radius is too.
  const r = radius.tile * 1.15;
  return {
    transform: `translate(${tx}px, ${ty}px) scale(${s})`,
    clip: `inset(${rect.top}px ${W - rect.right}px ${H - rect.bottom}px ${rect.left}px round ${r}px)`,
  };
}

/**
 * Full-screen layer for the tile ↔ section zoom. The tile scene sits in a square as big as
 * the longest screen side, centred; scaling the square (transform) while clipping the layer
 * (clip-path: inset) moves it exactly between the tile's rect and the full screen.
 */
export function ZoomLayer({ apiRef, reducedMotion }: { apiRef: MutableRefObject<ZoomApi | null>; reducedMotion: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLDivElement>(null);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const layer = layerRef.current!;
    const square = squareRef.current!;
    let covering = false;

    const size = () => {
      const S = Math.max(window.innerWidth, window.innerHeight);
      square.style.width = square.style.height = `${S}px`;
    };
    const set = (g: Geometry, opacity = 1) => {
      layer.getAnimations().forEach((a) => a.cancel());
      square.getAnimations().forEach((a) => a.cancel());
      square.style.transform = g.transform;
      layer.style.clipPath = g.clip;
      layer.style.opacity = String(opacity);
    };
    const show = (scene: SceneId) => {
      size();
      square.dataset.scene = scene;
      layer.dataset.visible = 'true';
      covering = true;
    };
    const hide = () => {
      layer.dataset.visible = 'false';
      set(geometry(null), 1);
      covering = false;
    };
    const run = async (anims: Animation[]) => {
      try {
        await Promise.all(anims.map((a) => a.finished));
      } catch {
        // Cancelled by a newer transition: fine.
      }
    };
    const fade = async (from: number, to: number, ms: number) => {
      const a = layer.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: motion.easeOut, fill: 'forwards' });
      await run([a]);
      layer.style.opacity = String(to);
      a.cancel();
    };
    const move = async (from: Geometry, to: Geometry) => {
      const opts: KeyframeAnimationOptions = { duration: motion.zoom, easing: motion.easeInOut, fill: 'forwards' };
      const a = square.animate([{ transform: from.transform }, { transform: to.transform }], opts);
      const b = layer.animate([{ clipPath: from.clip }, { clipPath: to.clip }], opts);
      await run([a, b]);
      set(to, Number(layer.style.opacity || 1));
    };

    apiRef.current = {
      async grow(from, scene) {
        show(scene);
        if (reducedRef.current || !from) {
          set(geometry(null), 0);
          await fade(0, 1, motion.base);
          return;
        }
        const start = geometry(from);
        set(start, 1);
        await move(start, geometry(null));
      },
      async cover(scene, ms) {
        show(scene);
        set(geometry(null), 0);
        await fade(0, 1, ms);
      },
      showNow(scene) {
        show(scene);
        set(geometry(null), 1);
      },
      async shrink(to) {
        if (!covering) return;
        if (reducedRef.current || !to) {
          await fade(1, 0, motion.slow);
          hide();
          return;
        }
        await move(geometry(null), geometry(to));
        // Hand over to the real tile underneath.
        await fade(1, 0, motion.fast);
        hide();
      },
      async dissolve(ms = motion.slow) {
        if (!covering) return;
        await fade(1, 0, ms);
        hide();
      },
      isCovering: () => covering,
    };
    window.addEventListener('resize', size);
    return () => {
      window.removeEventListener('resize', size);
      apiRef.current = null;
    };
  }, [apiRef]);

  return (
    <div ref={layerRef} className={styles.layer} data-visible="false" aria-hidden="true">
      <div ref={squareRef} className={styles.square} data-scene="skyline">
        {SCENES.map((id) => (
          <div key={id} className={styles.scene} data-id={id}>
            <SceneArt id={id} variant="tile" active />
          </div>
        ))}
      </div>
    </div>
  );
}
