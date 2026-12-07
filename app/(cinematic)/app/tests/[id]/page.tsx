import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SectionFrame } from '@/components/shell/SectionFrame';
import { TestHub } from '@/components/tests/TestHub';
import { requireRole } from '@/lib/auth/session';
import { buildListingKit } from '@/server/listing';
import { reportForFounder } from '@/server/reports';
import { NotFoundError } from '@/server/tests';

export const metadata: Metadata = { title: 'Your test' };

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole('FOUNDER');
  const { id } = await params;
  const data = await reportForFounder(user.id, id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const { test, report, snapshots } = data;
  const startAt = test.startAt ?? test.createdAt;
  const endAt = test.endAt ?? new Date(startAt.getTime() + test.days * 86_400_000);
  const product = { ...test.product, kind: test.product.kind, priceCents: test.offerVersion?.priceCents ?? test.product.priceCents, currency: test.currency };
  const names = new Map(test.placements.map((p) => [p.id, p.channel.name]));
  return (
    <SectionFrame title={test.product.name} description={test.product.pitch}>
      <TestHub
        test={{
          id: test.id,
          status: test.status,
          mode: test.mode,
          hypothesis: test.hypothesis,
          minSales: test.minSales,
          minViews: test.minViews,
          days: test.days,
          currency: test.currency,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          product: { name: test.product.name, pitch: test.product.pitch, priceCents: product.priceCents, imageIds: test.product.images.map((i) => i.id) },
        }}
        placements={test.placements.map((p) => {
          const s = p.stats[0];
          return {
            id: p.id,
            status: p.status,
            shortCode: p.shortCode,
            listingUrl: p.listingUrl,
            channel: { key: p.channel.key, name: p.channel.name, kind: p.channel.kind, feeNote: p.channel.feeNote, connectNote: p.channel.connectNote },
            kit: buildListingKit(product, p.channel, p.shortCode),
            stats: s ? { views: s.views, likes: s.likes, messages: s.messages } : null,
          };
        })}
        orders={test.orders.map((o) => ({
          id: o.id,
          placementId: o.placementId,
          channelName: o.placementId ? (names.get(o.placementId) ?? 'Unknown') : 'Somewhere else',
          source: o.source,
          quantity: o.quantity,
          amountCents: o.amountCents,
          feeCents: o.feeCents,
          refundedCents: o.refundedCents,
          soldAt: o.soldAt.toISOString(),
        }))}
        report={report}
        dayOne={snapshots.find((s) => s.day === 1)?.report ?? null}
        firstFeedbackAt={new Date(startAt.getTime() + 86_400_000).toISOString()}
      />
    </SectionFrame>
  );
}
