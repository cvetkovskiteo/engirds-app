'use client';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { sound } from '@/lib/effects';
import { Icon, type IconName } from './Icon';
import styles from './Button.module.css';

export type ButtonVariant = 'default' | 'primary' | 'danger' | 'ghost';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  size?: 'md' | 'sm' | 'lg';
  children?: ReactNode;
  /** Play the soft tick on hover and focus (default true). */
  tick?: boolean;
};

/** Pill button. Hover/focus: cyan border, glow, lift 2px, tick. Pressed: scale 0.97. */
export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'default', icon, iconRight, loading = false, size = 'md', className, children, disabled, tick = true, onMouseEnter, onFocus, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={[styles.button, styles[variant], styles[size], loading ? styles.loading : '', className ?? ''].join(' ')}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onMouseEnter={(e) => {
        if (tick && !disabled && !loading) sound('tick');
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        if (tick && e.currentTarget.matches(':focus-visible')) sound('tick');
        onFocus?.(e);
      }}
      {...rest}
    >
      {loading ? <span className={styles.spinner} aria-hidden /> : icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      {children ? <span className={styles.text}>{children}</span> : null}
      {iconRight && !loading ? <Icon name={iconRight} size={size === 'sm' ? 16 : 18} /> : null}
    </button>
  );
});
