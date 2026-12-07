'use client';
/** Partner section screens for Part 1: demo numbers in Demo mode, empty states in Live mode. */
import { demoPublished, demoRequests } from '@/lib/demo';
import { formatCount, formatMoney } from '@/lib/format';
import { PersonCard } from '@/components/ui/PersonCard';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataTable } from '@/components/ui/DataTable';
import { StatTile } from '@/components/ui/StatTile';
import { BarChart } from '@/components/ui/charts';
import { Card } from '@/components/ui/Glass';
import { usePrefs } from '@/components/shell/PrefsProvider';
import styles from './sections.module.css';

function useDemo() {
  return usePrefs().dataMode === 'DEMO';
}

export function RequestsContent() {
  if (!useDemo()) {
    return <EmptyState icon="inbox" title="No requests waiting" body="When a founder picks your channel for a test, the request shows up here with the offer, the date and the fee." />;
  }
  return (
    <div className={styles.stack}>
      {demoRequests.map((r) => (
        <PersonCard key={r.id} name={r.founder} detail={`${r.offer}, proposed for ${r.date}`} meta={`Fee ${formatMoney(r.fee)}`} aside={<StatusPill status="PENDING" />} />
      ))}
    </div>
  );
}

export function PublishedContent() {
  if (!useDemo()) {
    return <EmptyState icon="send" title="Nothing published yet" body="Placements you run show up here with their date and reference, so founders can match buyers to them." />;
  }
  return (
    <DataTable
      caption="Placements you published"
      showCaption
      rows={demoPublished}
      rowKey={(r) => r.id}
      initialSort={{ key: 'date', dir: 'desc' }}
      columns={[
        { key: 'offer', header: 'Offer', sortValue: (r) => r.offer },
        { key: 'date', header: 'Date', sortValue: (r) => Date.parse(r.date) },
        { key: 'reference', header: 'Reference' },
        { key: 'status', header: 'Status', render: (r) => <StatusPill status={r.status} /> },
      ]}
    />
  );
}

export function ResultsContent() {
  if (!useDemo()) {
    return <EmptyState icon="chart-bar" title="No results yet" body="Totals for each placement appear once it is published: visitors and buyers, never names or emails." />;
  }
  const visitors = demoPublished.reduce((n, p) => n + p.visitors, 0);
  const buyers = demoPublished.reduce((n, p) => n + p.buyers, 0);
  return (
    <>
      <div className={styles.stats}>
        <StatTile label="Placements" icon="send" value={demoPublished.length} />
        <StatTile label="Visitors sent" icon="eye" value={formatCount(visitors)} />
        <StatTile label="Buyers" icon="users" value={buyers} hint="Totals only. Buyer details stay with the founder." />
      </div>
      <Card>
        <BarChart title="Buyers per placement" bars={demoPublished.map((p) => ({ id: p.id, label: `${p.offer} (${p.date})`, value: p.buyers }))} />
      </Card>
    </>
  );
}
