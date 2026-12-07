import styles from './StatusPill.module.css';

export type PillTone = 'neutral' | 'info' | 'success' | 'warning';

/** Placement and job statuses and how each reads. Status colours always come with a label. */
const STATUS: Record<string, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Pending', tone: 'neutral' },
  PREPARED: { label: 'Prepared', tone: 'info' },
  SCHEDULED: { label: 'Scheduled', tone: 'info' },
  PUBLISHED: { label: 'Published', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'warning' },
  FAILED: { label: 'Failed', tone: 'warning' },
  CANCELED: { label: 'Canceled', tone: 'neutral' },
  UNCERTAIN: { label: 'Not confirmed', tone: 'warning' },
  RUNNING: { label: 'Running', tone: 'info' },
  DONE: { label: 'Done', tone: 'success' },
  DRAFT: { label: 'Draft', tone: 'neutral' },
  LOCKED: { label: 'Rule locked', tone: 'info' },
  LIVE: { label: 'Live', tone: 'success' },
};

type Props = { status?: string; tone?: PillTone; children?: React.ReactNode };

export function StatusPill({ status, tone, children }: Props) {
  const known = status ? STATUS[status] : undefined;
  const t = tone ?? known?.tone ?? 'neutral';
  return (
    <span className={[styles.pill, styles[t]].join(' ')}>
      <span className={styles.dot} aria-hidden="true" />
      {children ?? known?.label ?? status}
    </span>
  );
}
