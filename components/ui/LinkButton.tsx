'use client';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { sound } from '@/lib/effects';
import { Icon, type IconName } from './Icon';
import styles from './Button.module.css';

type Props = ComponentProps<typeof Link> & { variant?: 'default' | 'primary' | 'ghost'; size?: 'sm' | 'md' | 'lg'; icon?: IconName; iconRight?: IconName };

/** A link that looks like a Button (for navigation, so it opens in a new tab with Cmd-click). */
export function LinkButton({ variant = 'default', size = 'md', icon, iconRight, className, children, onMouseEnter, ...rest }: Props) {
  return (
    <Link
      className={[styles.button, styles[variant], styles[size], className ?? ''].join(' ')}
      onMouseEnter={(e) => {
        sound('tick');
        onMouseEnter?.(e);
      }}
      {...rest}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      <span className={styles.text}>{children}</span>
      {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 16 : 18} /> : null}
    </Link>
  );
}
