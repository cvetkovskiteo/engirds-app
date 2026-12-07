'use client';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { sound } from '@/lib/effects';
import { Icon, type IconName } from './Icon';
import styles from './IconButton.module.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  /** Accessible name (also shown as a tooltip). */
  label: string;
  size?: 'sm' | 'md' | 'lg';
  /** Toggle buttons: pass true/false to expose aria-pressed and the active style. */
  pressed?: boolean;
};

/** Round glass icon button. */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { icon, label, size = 'md', pressed, className, onMouseEnter, onFocus, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      aria-label={label}
      title={label}
      aria-pressed={pressed === undefined ? undefined : pressed}
      className={[styles.button, styles[size], pressed ? styles.pressed : '', className ?? ''].join(' ')}
      onMouseEnter={(e) => {
        sound('tick');
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) sound('tick');
        onFocus?.(e);
      }}
      {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 16 : size === 'lg' ? 22 : 19} />
    </button>
  );
});
