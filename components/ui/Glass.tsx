import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import styles from './Glass.module.css';

type Props = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  /** card = 16px radius (default), tile = 24px, flat = no padding. */
  shape?: 'card' | 'tile';
  padded?: boolean;
  interactive?: boolean;
  children?: ReactNode;
};

/** Glass panel / card: translucent navy, 24px blur, 12% white border, inner highlight, soft shadow. */
export function Glass({ as: Tag = 'div', shape = 'card', padded = true, interactive = false, className, children, ...rest }: Props) {
  return (
    <Tag
      className={['glass', styles.glass, styles[shape], padded ? styles.padded : '', interactive ? styles.interactive : '', className ?? ''].join(' ')}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Card with an optional label and title row. */
export function Card({
  label,
  title,
  actions,
  children,
  className,
  ...rest
}: Omit<Props, 'title'> & { label?: ReactNode; title?: ReactNode; actions?: ReactNode }) {
  return (
    <Glass className={[styles.card, className ?? ''].join(' ')} {...rest}>
      {label || title || actions ? (
        <div className={styles.head}>
          <div>
            {label ? <div className="label">{label}</div> : null}
            {title ? <h3 className={styles.title}>{title}</h3> : null}
          </div>
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </Glass>
  );
}
