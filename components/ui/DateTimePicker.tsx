'use client';
import type { ReactNode } from 'react';
import { Field } from './Field';
import { Icon } from './Icon';
import fieldStyles from './Field.module.css';
import styles from './DateTimePicker.module.css';

type Props = {
  label: ReactNode;
  /** Local date-time, 'YYYY-MM-DDTHH:mm'. */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  hint?: ReactNode;
  error?: ReactNode;
  dateOnly?: boolean;
  name?: string;
};

/** Date and time in the visitor's own time zone, using the browser's accessible picker. */
export function DateTimePicker({ label, value, onChange, min, max, hint, error, dateOnly, name }: Props) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ id, describedBy, invalid }) => (
        <div className={[fieldStyles.control, invalid ? fieldStyles.invalid : ''].join(' ')}>
          <span className={fieldStyles.affix}>
            <Icon name={dateOnly ? 'calendar' : 'clock'} size={16} />
          </span>
          <input
            id={id}
            name={name}
            type={dateOnly ? 'date' : 'datetime-local'}
            value={value}
            min={min}
            max={max}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={[fieldStyles.input, styles.input].join(' ')}
          />
        </div>
      )}
    </Field>
  );
}
