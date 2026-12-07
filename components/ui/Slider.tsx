'use client';
import { useId, type CSSProperties } from 'react';
import { sound } from '@/lib/effects';
import styles from './Slider.module.css';

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** One word per step, e.g. ['Very low', 'Low', 'Medium', 'High', 'Very high']. */
  steps?: string[];
  hint?: string;
};

/** 1–5 scale for ratings (Five Forces pressure, SWOT weight). Keyboard: arrows, Home, End. */
export function Slider({ label, value, onChange, min = 1, max = 5, steps, hint }: Props) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  const name = steps?.[value - min];
  return (
    <div className={styles.slider}>
      <div className={styles.head}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        <span className={`${styles.value} tabular`}>
          {value}
          {name ? <span className={styles.name}>{name}</span> : null}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-valuetext={name ? `${value}, ${name}` : String(value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={styles.range}
        style={{ '--pct': `${pct}%` } as CSSProperties}
        onChange={(e) => {
          sound('tick');
          onChange(Number(e.target.value));
        }}
      />
      <div className={styles.ticks} aria-hidden="true">
        {Array.from({ length: max - min + 1 }, (_, i) => (
          <span key={i} className={i + min <= value ? styles.tickOn : undefined}>
            {i + min}
          </span>
        ))}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
