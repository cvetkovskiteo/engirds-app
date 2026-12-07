'use client';
import type { ReactNode, SelectHTMLAttributes } from 'react';
import { sound } from '@/lib/effects';
import { Field } from './Field';
import { Icon } from './Icon';
import fieldStyles from './Field.module.css';
import styles from './Select.module.css';

export type Option = { value: string; label: string; hint?: string; disabled?: boolean };

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> & {
  label: ReactNode;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: ReactNode;
};

/** Native select in glass: keyboard, screen readers and phones get their own picker. */
export function Select({ label, options, value, onChange, placeholder, hint, error, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ id, describedBy, invalid }) => (
        <div className={[fieldStyles.control, styles.control, invalid ? fieldStyles.invalid : ''].join(' ')}>
          <select
            id={id}
            value={value}
            onChange={(e) => {
              sound('select');
              onChange(e.target.value);
            }}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={[fieldStyles.input, styles.select].join(' ')}
            {...rest}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options.map((o) => (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ))}
          </select>
          <span className={styles.chevron} aria-hidden="true">
            <Icon name="chevron-down" size={16} />
          </span>
        </div>
      )}
    </Field>
  );
}

type MultiProps = {
  label: string;
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  hint?: ReactNode;
  max?: number;
};

/** Pick several: a group of toggle chips (each one says if it is selected). */
export function MultiSelect({ label, options, value, onChange, hint, max }: MultiProps) {
  const full = max !== undefined && value.length >= max;
  return (
    <fieldset className={styles.fieldset}>
      <legend className={fieldStyles.label}>
        {label}
        <span className={styles.count}>
          {value.length} selected{max !== undefined ? ` of ${max}` : ''}
        </span>
      </legend>
      <div className={styles.chips}>
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              disabled={o.disabled || (!on && full)}
              title={o.hint}
              className={[styles.chip, on ? styles.on : ''].join(' ')}
              onClick={() => {
                sound('select');
                onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value]);
              }}
            >
              <span className={styles.box} aria-hidden="true">
                {on ? <Icon name="check" size={12} /> : null}
              </span>
              {o.label}
            </button>
          );
        })}
      </div>
      {hint ? <p className={fieldStyles.hint}>{hint}</p> : null}
    </fieldset>
  );
}
