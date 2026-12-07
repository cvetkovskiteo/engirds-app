'use client';
import type { Report, VerdictKind } from '@/server/reports/compute';
import { StatusPill, type PillTone } from '@/components/ui/StatusPill';
import { Icon } from '@/components/ui/Icon';
import { formatMoney } from '@/lib/format';
import styles from './tests.module.css';

export const verdictTone: Record<VerdictKind, PillTone> = {
  NO_SALES_YET: 'neutral',
  ON_TRACK: 'info',
  BEHIND: 'warning',
  TARGET_MET: 'success',
  TARGET_MISSED: 'warning',
  INSUFFICIENT_REACH: 'warning',
};

export const centsMoney = (cents: number, currency: string) => formatMoney(cents / 100, currency, { cents: cents % 100 !== 0 });

/** The written feedback: where it sold most, each channel in one line, pace, one limitation, one next step. */
export function FeedbackBody({ report, currency }: { report: Report; currency: string }) {
  const best = report.best;
  return (
    <div className={styles.feedback}>
      <p className={styles.headline}>{report.summary.headline}</p>
      {best ? (
        <div className={styles.best} data-testid="best-channel">
          <Icon name="target" size={22} />
          <span className={styles.bestText}>
            <span className="label">Sold most on</span>
            <strong>{best.channelName}</strong>
            <span className={styles.small}>
              {best.sales} of {report.totals.sales} sales ({Math.round(best.share * 100)}%), {centsMoney(best.netCents, currency)} in
              {best.costPerSaleCents !== null ? `, ${centsMoney(best.costPerSaleCents, currency)} cost per sale` : ''}
            </span>
          </span>
        </div>
      ) : null}
      {report.summary.lines.length ? (
        <ul className={styles.lines}>
          {report.summary.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
      <div className={styles.verdict}>
        <StatusPill tone={verdictTone[report.verdict.kind]}>{report.verdict.label}</StatusPill>
        <span className={styles.small}>{report.summary.pace.replace(`${report.verdict.label}: `, '')}</span>
      </div>
      <div className={styles.advice}>
        <div className={styles.adviceItem}>
          <span className="label">Next step</span>
          <span>{report.summary.nextStep}</span>
        </div>
        <div className={styles.adviceItem}>
          <span className="label">Keep in mind</span>
          <span>{report.summary.limitation}</span>
        </div>
      </div>
    </div>
  );
}
