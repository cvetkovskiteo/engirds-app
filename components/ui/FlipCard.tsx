'use client';
import { useState, type ReactNode } from 'react';
import { sound } from '@/lib/effects';
import styles from './FlipCard.module.css';

type Props = { front: ReactNode; back: ReactNode; label: string; height?: number };

/** Card with two sides (question and answer, idea and evidence). Click or Enter to turn it. */
export function FlipCard({ front, back, label, height = 220 }: Props) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      className={[styles.card, flipped ? styles.flipped : ''].join(' ')}
      style={{ height }}
      aria-pressed={flipped}
      aria-label={`${label}: ${flipped ? 'showing the back. Turn to the front' : 'showing the front. Turn to the back'}`}
      onClick={() => {
        sound('whoosh');
        setFlipped((f) => !f);
      }}
    >
      <span className={styles.inner}>
        <span className={[styles.face, 'glass'].join(' ')} aria-hidden={flipped}>
          {front}
        </span>
        <span className={[styles.face, styles.back, 'glass'].join(' ')} aria-hidden={!flipped}>
          {back}
        </span>
      </span>
    </button>
  );
}
