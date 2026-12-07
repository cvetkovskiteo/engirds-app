'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { sound } from '@/lib/effects';
import { Icon } from './Icon';
import styles from './WhyChip.module.css';

/** "Why?" chip: opens a short explanation of how a number was worked out. */
export function WhyChip({ label = 'Why?', children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);
  return (
    <span className={styles.wrap} ref={ref}>
      <button
        type="button"
        className={[styles.chip, open ? styles.open : ''].join(' ')}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          sound('tick');
          setOpen((o) => !o);
        }}
      >
        <Icon name="info" size={13} />
        {label}
      </button>
      {open ? (
        <span id={id} className={styles.pop} role="note">
          {children}
        </span>
      ) : null}
    </span>
  );
}
