import type { ReactNode } from 'react';
import styles from './PersonCard.module.css';

type Props = {
  name: string;
  detail?: string;
  meta?: ReactNode;
  aside?: ReactNode;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

/** A buyer, partner or founder: initials avatar (no photos), name, one detail line. */
export function PersonCard({ name, detail, meta, aside }: Props) {
  return (
    <div className={['glass', styles.card].join(' ')}>
      <span className={styles.avatar} aria-hidden="true">
        {initials(name)}
      </span>
      <div className={styles.body}>
        <p className={styles.name}>{name}</p>
        {detail ? <p className={styles.detail}>{detail}</p> : null}
        {meta ? <div className={styles.meta}>{meta}</div> : null}
      </div>
      {aside ? <div className={styles.aside}>{aside}</div> : null}
    </div>
  );
}
