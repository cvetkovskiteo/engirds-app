import { db } from '@/lib/db';
import { computeReport, type Report, type ReportInput } from '@/server/reports/compute';
import { closeTest, getTest, getTestById, type FullTest } from '@/server/tests';

/** Turns a stored test into report input. Only the latest views entry per channel counts. */
export function reportInputFor(t: FullTest, now = new Date()): ReportInput {
  const startAt = t.startAt ?? t.createdAt;
  const endAt = t.endAt ?? new Date(startAt.getTime() + t.days * 86_400_000);
  return {
    name: t.name,
    productName: t.product.name,
    priceCents: t.offerVersion?.priceCents ?? t.product.priceCents,
    currency: t.currency,
    rule: { minSales: t.minSales, minViews: t.minViews, days: t.days },
    startAt,
    endAt,
    closed: t.status === 'CLOSED',
    now,
    placements: t.placements.map((p) => ({
      id: p.id,
      channelKey: p.channel.key,
      channelName: p.channel.name,
      listed: p.status === 'PUBLISHED',
      listedAt: p.listedAt,
      costCents: p.costCents,
      costKnown: p.costKnown,
    })),
    // Only sales inside the test, and none after the moment this report describes.
    orders: t.orders.filter((o) => o.soldAt <= endAt && o.soldAt <= now).map((o) => ({
      placementId: o.placementId,
      quantity: o.quantity,
      amountCents: o.amountCents,
      feeCents: o.feeCents,
      refundedCents: o.refundedCents,
      soldAt: o.soldAt,
    })),
    stats: t.placements.flatMap((p) => {
      const latest = p.stats.find((s) => s.at <= now) ?? null;
      return latest ? [{ placementId: p.id, views: latest.views, likes: latest.likes, messages: latest.messages, at: latest.at }] : [];
    }),
  };
}

export type SavedSnapshot = { day: number; createdAt: string; report: Report };

export async function reportForFounder(founderId: string, id: string, now = new Date()) {
  const test = await getTest(founderId, id);
  const report = computeReport(reportInputFor(test, now));
  const snapshots: SavedSnapshot[] = test.snapshots.map((s) => ({ day: s.day, createdAt: s.createdAt.toISOString(), report: JSON.parse(s.data) as Report }));
  return { test, report, snapshots };
}

/**
 * Freezes the feedback for a day (1 = after 24 hours, 0 = final) and tells the founder.
 * Runs in the worker. Idempotent: the same day is written once.
 */
export async function writeSnapshot(experimentId: string, day: number, now = new Date()) {
  const test = await getTestById(experimentId);
  if (!test) return null;
  const existing = await db.reportSnapshot.findUnique({ where: { experimentId_day: { experimentId, day } } });
  if (existing) return existing;
  const asOf = day > 0 && test.startAt ? new Date(Math.min(now.getTime(), test.startAt.getTime() + day * 86_400_000)) : now;
  const report = computeReport(reportInputFor(test, asOf));
  try {
    const snap = await db.reportSnapshot.create({ data: { experimentId, day, data: JSON.stringify(report) } });
    await db.notification.create({
      data: {
        userId: test.founderId,
        kind: day === 0 ? 'report.final' : 'report.day',
        title: day === 0 ? `${test.product.name}: final result` : `${test.product.name}: day ${day} feedback`,
        body: `${report.summary.headline} ${report.verdict.label}.`,
        href: `/app/reports/${experimentId}`,
      },
    });
    return snap;
  } catch (err) {
    if (typeof err === 'object' && err && 'code' in err && err.code === 'P2002') {
      return db.reportSnapshot.findUnique({ where: { experimentId_day: { experimentId, day } } });
    }
    throw err;
  }
}

/** Worker: the test reached its end date (or the founder ended it). */
export async function finishTest(experimentId: string, now = new Date()) {
  await closeTest(experimentId, now);
  return writeSnapshot(experimentId, 0, now);
}

export async function unseenNotifications(userId: string) {
  return db.notification.findMany({ where: { userId, seenAt: null }, orderBy: { createdAt: 'asc' }, take: 5 });
}

export async function markNotificationsSeen(userId: string, ids: string[]) {
  await db.notification.updateMany({ where: { userId, id: { in: ids }, seenAt: null }, data: { seenAt: new Date() } });
}

/** HUD for the founder's live test: name, evidence stars, city lights and the radar. */
export async function liveHudFor(founderId: string, now = new Date()) {
  const test = await db.experiment.findFirst({
    where: { founderId, mode: 'LIVE', status: { in: ['RUNNING', 'CLOSED'] } },
    orderBy: [{ status: 'desc' }, { startAt: 'desc' }],
    select: { id: true },
  });
  if (!test) return null;
  const full = await getTestById(test.id);
  if (!full) return null;
  const report = computeReport(reportInputFor(full, now));
  return {
    name: full.product.name,
    stars: report.stars,
    cityLights: report.cityLights,
    minimap: {
      offer: { label: full.product.name },
      placements: report.rows.map((r) => ({
        id: r.placementId ?? r.channelKey,
        label: r.channelName,
        visitors: r.views,
        buyers: r.sales,
        status: r.listed ? ('PUBLISHED' as const) : ('PREPARED' as const),
      })),
    },
  };
}
