'use client';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import styles from './Field.module.css';

type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  id?: string;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
  className?: string;
};

/** Label + control + hint/error, wired with ids and aria attributes. */
export function Field({ label, hint, error, id, children, className }: FieldProps) {
  const auto = useId();
  const fieldId = id ?? `f${auto}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={[styles.field, className ?? ''].join(' ')}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      {children({ id: fieldId, describedBy, invalid: Boolean(error) })}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode; error?: ReactNode; prefix?: ReactNode; suffix?: ReactNode };

/** Glass text input with label. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, hint, error, id, className, prefix, suffix, ...rest }, ref) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={className}>
      {({ id: fid, describedBy, invalid }) => (
        <div className={[styles.control, invalid ? styles.invalid : ''].join(' ')}>
          {prefix ? <span className={styles.affix}>{prefix}</span> : null}
          <input ref={ref} id={fid} aria-describedby={describedBy} aria-invalid={invalid || undefined} className={styles.input} {...rest} />
          {suffix ? <span className={styles.affix}>{suffix}</span> : null}
        </div>
      )}
    </Field>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; hint?: ReactNode; error?: ReactNode };

/** Glass textarea with label. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, hint, error, id, className, rows = 4, ...rest }, ref) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={className}>
      {({ id: fid, describedBy, invalid }) => (
        <div className={[styles.control, styles.area, invalid ? styles.invalid : ''].join(' ')}>
          <textarea ref={ref} id={fid} rows={rows} aria-describedby={describedBy} aria-invalid={invalid || undefined} className={styles.input} {...rest} />
        </div>
      )}
    </Field>
  );
});
