'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { currencySymbol } from '@/lib/format';
import { Field } from './Field';
import { Icon } from './Icon';
import fieldStyles from './Field.module.css';
import styles from './NumberInput.module.css';

type Props = {
  label: ReactNode;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  decimals?: number;
  prefix?: ReactNode;
  suffix?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  name?: string;
};

function clamp(n: number, min?: number, max?: number) {
  if (min !== undefined && n < min) return min;
  if (max !== undefined && n > max) return max;
  return n;
}

/** Number field with − and + buttons. Accepts a comma or a dot as the decimal mark. */
export function NumberInput({ label, value, onChange, min, max, step = 1, decimals = 0, prefix, suffix, hint, error, placeholder, name }: Props) {
  const [text, setText] = useState(value === null ? '' : value.toFixed(decimals));
  useEffect(() => {
    setText((t) => {
      const parsed = Number(t.replace(',', '.'));
      return value === null ? (t === '' ? t : '') : parsed === value ? t : value.toFixed(decimals);
    });
  }, [value, decimals]);

  const commit = (raw: string) => {
    const cleaned = raw.replace(',', '.').trim();
    if (cleaned === '') return onChange(null);
    const n = Number(cleaned);
    if (Number.isFinite(n)) onChange(clamp(Number(n.toFixed(decimals)), min, max));
  };
  const bump = (dir: 1 | -1) => {
    const next = clamp(Number(((value ?? min ?? 0) + dir * step).toFixed(decimals)), min, max);
    onChange(next);
    setText(next.toFixed(decimals));
  };

  return (
    <Field label={label} hint={hint} error={error}>
      {({ id, describedBy, invalid }) => (
        <div className={[fieldStyles.control, styles.control, invalid ? fieldStyles.invalid : ''].join(' ')}>
          <button type="button" className={styles.step} onClick={() => bump(-1)} aria-label="Decrease" disabled={value !== null && min !== undefined && value <= min}>
            <Icon name="minus" size={16} />
          </button>
          {prefix ? <span className={fieldStyles.affix}>{prefix}</span> : null}
          <input
            id={id}
            name={name}
            inputMode={decimals ? 'decimal' : 'numeric'}
            autoComplete="off"
            className={[fieldStyles.input, styles.input].join(' ')}
            value={text}
            placeholder={placeholder}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => {
              setText(e.target.value);
              commit(e.target.value);
            }}
            onBlur={() => setText(value === null ? '' : value.toFixed(decimals))}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                bump(e.key === 'ArrowUp' ? 1 : -1);
              }
            }}
          />
          {suffix ? <span className={fieldStyles.affix}>{suffix}</span> : null}
          <button type="button" className={styles.step} onClick={() => bump(1)} aria-label="Increase" disabled={value !== null && max !== undefined && value >= max}>
            <Icon name="plus" size={16} />
          </button>
        </div>
      )}
    </Field>
  );
}

/** Money field: currency symbol in front, two decimals, never negative. */
export function CurrencyInput({ currency = 'EUR', ...props }: Omit<Props, 'prefix' | 'decimals' | 'min'> & { currency?: string; min?: number }) {
  return <NumberInput {...props} prefix={currencySymbol(currency)} decimals={2} min={props.min ?? 0} step={props.step ?? 1} />;
}
