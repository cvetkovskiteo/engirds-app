'use client';
import type { SceneId } from '@/lib/routes';
import { SceneArt } from './scenes';
import styles from './Backdrop.module.css';

// The skyline's big scene is the canvas world itself, so it has no layer here.
const LAYERS: SceneId[] = ['street', 'beach', 'tower', 'ocean', 'streak'];

/**
 * Big scenes between the world and the page. All are mounted; the active one fades in
 * over 600ms (home row focus, or the open section). Only the active one animates.
 */
export function Backdrop({ scene, lite }: { scene: SceneId | null; lite: boolean }) {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      {LAYERS.map((id) => (
        <div key={id} className={[styles.layer, id === scene ? styles.on : ''].join(' ')} data-scene={id}>
          <SceneArt id={id} variant="backdrop" active={id === scene && !lite} />
        </div>
      ))}
    </div>
  );
}
