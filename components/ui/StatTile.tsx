import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { WhyChip } from './WhyChip';
import styles from './StatTile.module.css';

type Props = {
  label: string;
  value: ReactNode;
  /** Small text after the value, e.g. "of 12". */
  unit?: ReactNode;
  icon?: IconName;
  /** Signed change against a named period, e.g. { text: '+2 since yesterday', good: true }. */
  delta?: { text: string; good: boolean | null };
  hint?: ReactNode;
  why?: ReactNode;
};

/** One headline number with its label. Delta colour = direction × whether that direction is good. */
export function StatTile({ label, value, unit, icon, delta, hint, why }: Props) {
  return (
    <div className={['glass', styles.tile].join(' ')}>
      <div className={styles.head}>
        <span className={styles.label}>
          {icon ? <Icon name={icon} size={16} /> : null}
          {label}
        </span>
        {why ? <WhyChip>{why}</WhyChip> : null}
      </div>
      <div className={styles.valueRow}>
        <span className={`${styles.value} tabular`}>{value}</span>
        {unit ? <span className={styles.unit}>{unit}</span> : null}
      </div>
      {delta ? (
        <span className={[styles.delta, delta.good === true ? styles.good : delta.good === false ? styles.bad : ''].join(' ')}>
          {delta.text}
        </span>
      ) : null}
      {hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}
