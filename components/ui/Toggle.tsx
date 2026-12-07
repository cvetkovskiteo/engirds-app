'use client';
import { useId } from 'react';
import { sound } from '@/lib/effects';
import styles from './Toggle.module.css';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
};

/** On/off switch with a visible label. */
export function Toggle({ checked, onChange, label, description, disabled }: Props) {
  const id = useId();
  return (
    <div className={styles.row}>
      <div className={styles.text}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className={[styles.switch, checked ? styles.on : ''].join(' ')}
        onClick={() => {
          sound('select');
          onChange(!checked);
        }}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
}
