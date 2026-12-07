'use client';
import { useEffect, useState } from 'react';
import { isTypingTarget } from '@/lib/keys';
import styles from './FpsCounter.module.css';

/**
 * Hidden frame-rate counter, toggled with the F key. Measures real animation frames
 * (requestAnimationFrame) twice a second and shows the slowest frame in that window.
 * The loop only runs while the counter is visible.
 */
export function FpsCounter() {
  const [on, setOn] = useState(false);
  const [stats, setStats] = useState<{ fps: number; worst: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'f' && e.key !== 'F') return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || isTypingTarget(e.target)) return;
      setOn((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!on) {
      setStats(null);
      return;
    }
    let raf = 0;
    let frames = 0;
    let start = performance.now();
    let last = start;
    let worst = 0;
    const loop = (now: number) => {
      frames += 1;
      worst = Math.max(worst, now - last);
      last = now;
      if (now - start >= 500) {
        setStats({ fps: Math.round((frames * 1000) / (now - start)), worst: Math.round(worst) });
        frames = 0;
        worst = 0;
        start = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // A hidden tab gets no frames; start a fresh window when it comes back.
    const onVisible = () => {
      frames = 0;
      worst = 0;
      start = last = performance.now();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className={styles.fps} data-testid="fps" data-fps={stats?.fps ?? 0} aria-label="Frame rate">
      <span className={`${styles.value} tabular`}>{stats ? stats.fps : '--'}</span>
      <span className={styles.unit}>fps</span>
      <span className={`${styles.worst} tabular`}>{stats ? `${stats.worst}ms max` : ''}</span>
    </div>
  );
}
