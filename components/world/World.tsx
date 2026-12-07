'use client';
import { useEffect, useRef } from 'react';
import { bus } from '@/lib/events';
import type { WorldMode } from '@/lib/routes';
import { WorldEngine } from './engine';
import { setWorld } from './worldRef';
import styles from './World.module.css';

/** Mounts the canvas world once. Mode, Lite mode and reduced motion are applied live. */
export function World({ mode, lite, reducedMotion }: { mode: WorldMode; lite: boolean; reducedMotion: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<WorldEngine | null>(null);
  const initial = useRef({ mode, lite, reducedMotion });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new WorldEngine(canvas, { ...initial.current, cityLights: bus.current('cityLights') ?? 35 });
    engineRef.current = engine;
    setWorld(engine);
    engine.start();
    const offLights = bus.on('cityLights', (p) => engine.setCityLights(p));
    const onMove = (e: PointerEvent) => engine.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      offLights();
      window.removeEventListener('pointermove', onMove);
      engine.destroy();
      setWorld(null);
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);
  useEffect(() => {
    engineRef.current?.setLite(lite);
  }, [lite]);
  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
