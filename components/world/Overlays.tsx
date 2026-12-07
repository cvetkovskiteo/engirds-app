'use client';
import { useEffect, useRef, useState } from 'react';
import { color } from '@/lib/tokens';
import styles from './Overlays.module.css';

/** Generates a small noise tile once, as a data URL (drawn in code, no image file). */
function makeGrain(): string {
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 60;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * World layer 7: animated grain, vignette and a diagonal light streak every 15–25s.
 * Plus a navy scrim whose strength depends on the page, to keep text on glass readable.
 */
export function Overlays({ lite, scrim }: { lite: boolean; scrim: 'home' | 'section' | 'auth' }) {
  const [grain, setGrain] = useState('');
  const streakRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGrain(makeGrain());
  }, []);

  useEffect(() => {
    if (lite) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = (first = false) => {
      timer = setTimeout(
        () => {
          streakRef.current?.animate(
            [
              { transform: 'translate3d(-70vw, 0, 0) rotate(-24deg)', opacity: 0 },
              { opacity: 0.32, offset: 0.25 },
              { opacity: 0.32, offset: 0.7 },
              { transform: 'translate3d(170vw, 0, 0) rotate(-24deg)', opacity: 0 },
            ],
            { duration: 1800, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
          );
          schedule();
        },
        first ? 4000 : 15000 + Math.random() * 10000,
      );
    };
    schedule(true);
    return () => clearTimeout(timer);
  }, [lite]);

  return (
    <>
      <div className={`${styles.scrim} ${styles[scrim]}`} aria-hidden="true" />
      {!lite && grain ? <div className={styles.grain} style={{ backgroundImage: `url(${grain})` }} aria-hidden="true" /> : null}
      <div className={styles.vignette} aria-hidden="true" />
      {!lite ? <div ref={streakRef} className={styles.streak} style={{ color: color.cyan200 }} aria-hidden="true" /> : null}
    </>
  );
}
