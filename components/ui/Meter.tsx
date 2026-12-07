import type { CSSProperties, ReactNode } from 'react';
import styles from './Meter.module.css';

type Props = {
  label: string;
  value: number;
  max: number;
  /** Marker for the target (e.g. the locked minimum). Defaults to max. */
  target?: number;
  caption?: ReactNode;
  tone?: 'accent' | 'success' | 'warning';
};

/** Progress towards a number, with an optional target marker. */
export function Meter({ label, value, max, target, caption, tone }: Props) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const tgt = target !== undefined ? Math.max(0, Math.min(100, (target / max) * 100)) : null;
  const t = tone ?? (target !== undefined && value >= target ? 'success' : 'accent');
  return (
    <div className={styles.meter}>
      <div className={styles.head}>
        <span className={styles.label}>{label}</span>
        {caption ? <span className={`${styles.caption} tabular`}>{caption}</span> : null}
      </div>
      <div
        className={[styles.track, styles[t]].join(' ')}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        style={{ '--pct': `${pct}%` } as CSSProperties}
      >
        <span className={styles.fill} />
        {tgt !== null ? <span className={styles.target} style={{ left: `${tgt}%` }} title="Target" /> : null}
      </div>
    </div>
  );
}
