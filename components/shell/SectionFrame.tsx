'use client';
import { Children, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { useShell } from './ShellContext';
import styles from './SectionFrame.module.css';

type Props = {
  title: string;
  description?: string;
  /** Extra controls on the right of the title (buttons, pills). */
  actions?: ReactNode;
  children?: ReactNode;
  /** Pages that are not tiles (admin, style guide) still get the frame and Esc. */
  backLabel?: string;
};

/**
 * Layout for every cinematic section: a Home button, the title, then content blocks that
 * slide up 16px one after another (60ms apart) once the zoom transition has finished.
 */
export function SectionFrame({ title, description, actions, children, backLabel = 'Home' }: Props) {
  const { goHome, zoomPhase } = useShell();
  const items = Children.toArray(children);
  return (
    <div className={[styles.frame, zoomPhase === 'covering' ? styles.wait : styles.enter].join(' ')}>
      <div className={styles.inner}>
        <header className={styles.header} style={{ '--i': 0 } as CSSProperties}>
          <Button variant="ghost" size="sm" icon="arrow-left" onClick={goHome} className={styles.back}>
            {backLabel}
          </Button>
          <div className={styles.titleRow}>
            <div>
              <h1 className={styles.title}>{title}</h1>
              {description ? <p className={styles.description}>{description}</p> : null}
            </div>
            {actions ? <div className={styles.actions}>{actions}</div> : null}
          </div>
        </header>
        {items.map((child, i) => (
          <div key={i} className={styles.item} style={{ '--i': i + 1 } as CSSProperties}>
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
