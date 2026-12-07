'use client';
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { sound } from '@/lib/effects';
import { Icon, type IconName } from './Icon';
import styles from './Tabs.module.css';

export type TabItem = { id: string; label: string; icon?: IconName; badge?: ReactNode };

type Props = {
  tabs: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  idPrefix?: string;
};

/** Pill tabs with a sliding cyan indicator. Arrow keys move between tabs (roving focus). */
export function Tabs({ tabs, value, onChange, label, idPrefix = 'tab' }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
    if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, tabs]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === value);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    e.stopPropagation();
    onChange(tabs[next].id);
    sound('tick');
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${tabs[next].id}"]`)?.focus();
  };

  return (
    <div ref={listRef} className={styles.list} role="tablist" aria-label={label} onKeyDown={onKey}>
      {indicator ? <span className={styles.indicator} style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }} /> : null}
      {tabs.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${idPrefix}-${t.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-${t.id}-panel`}
            tabIndex={selected ? 0 : -1}
            data-tab={t.id}
            className={[styles.tab, selected ? styles.selected : ''].join(' ')}
            onClick={() => {
              if (!selected) sound('select');
              onChange(t.id);
            }}
          >
            {t.icon ? <Icon name={t.icon} size={16} /> : null}
            {t.label}
            {t.badge !== undefined ? <span className={styles.badge}>{t.badge}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, tab, idPrefix = 'tab', children }: { id: string; tab: string; idPrefix?: string; children: ReactNode }) {
  if (id !== tab) return null;
  return (
    <div role="tabpanel" id={`${idPrefix}-${id}-panel`} aria-labelledby={`${idPrefix}-${id}`} tabIndex={0} className={styles.panel}>
      {children}
    </div>
  );
}
