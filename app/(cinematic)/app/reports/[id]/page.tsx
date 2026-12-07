import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SectionFrame } from '@/components/shell/SectionFrame';
import { Card } from '@/components/ui/Glass';
import { LinkButton } from '@/components/ui/LinkButton';
import { ProductScoreCard } from '@/components/tests/ProductScoreCard';
import { centsMoney, FeedbackBody } from '@/components/tests/Feedback';
import { requireRole } from '@/lib/auth/session';
import { formatCount } from '@/lib/format';
import { reportForFounder } from '@/server/reports';
import { NotFoundError } from '@/server/tests';
import styles from '@/components/tests/tests.module.css';

export const metadata: Metadata = { title: 'Final test report' };

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole('FOUNDER');
  const { id } = await params;
  const data = await reportForFounder(user.id, id).catch((error) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const { test, report } = data;
  const priceCents = test.offerVersion?.priceCents ?? test.product.priceCents;
  const listedCount = test.placements.filter((placement) => placement.status === 'PUBLISHED').length;

  return (
    <SectionFrame title="Your test report" description={`${test.product.name}: results, product score and the next strategic move.`}>
      <div className={styles.flow}>
        <div className={styles.reportStats}>
          <Card><span className="label">Sales</span><strong>{report.totals.sales} / {test.minSales}</strong><span className={styles.small}>paying buyers</span></Card>
          <Card><span className="label">Views</span><strong>{formatCount(report.totals.views)}{test.minViews ? ` / ${formatCount(test.minViews)}` : ''}</strong><span className={styles.small}>people reached</span></Card>
          <Card><span className="label">Money in</span><strong>{centsMoney(report.totals.netCents, test.currency)}</strong><span className={styles.small}>after refunds</span></Card>
        </div>
        <ProductScoreCard
          report={report}
          minSales={test.minSales}
          minViews={test.minViews}
          placementCount={test.placements.length}
          listedCount={listedCount}
          priceCents={priceCents}
          currency={test.currency}
        />
        <Card label="Market result" title={report.verdict.label}>
          <FeedbackBody report={report} currency={test.currency} />
        </Card>
        <div className={styles.reportActions}>
          <LinkButton href="/app/strategy" icon="target">Back to Strategy Lab</LinkButton>
          <LinkButton href={`/app/tests/${test.id}`} variant="ghost" icon="target">Back to test</LinkButton>
        </div>
      </div>
    </SectionFrame>
  );
}
