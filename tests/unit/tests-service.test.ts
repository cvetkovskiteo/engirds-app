import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { channelCatalog } from '@/lib/channels';
import { createProduct, getTest, importSales, launchTest, logSale, logStats, markListed, RuleError } from '@/server/tests';
import { reportForFounder, writeSnapshot } from '@/server/reports';

let founderId = '';
let otherId = '';

beforeAll(async () => {
  for (const [position, c] of channelCatalog.entries()) {
    const data = { ...c, accepts: c.accepts.join(','), position };
    await db.channel.upsert({ where: { key: c.key }, update: data, create: data });
  }
});

beforeEach(async () => {
  await db.experiment.deleteMany();
  await db.product.deleteMany();
  await db.notification.deleteMany();
  await db.job.deleteMany();
  await db.user.deleteMany({ where: { email: { in: ['f1@example.test', 'f2@example.test'] } } });
  founderId = (await db.user.create({ data: { email: 'f1@example.test', name: 'F1', passwordHash: 'x' } })).id;
  otherId = (await db.user.create({ data: { email: 'f2@example.test', name: 'F2', passwordHash: 'x' } })).id;
});

async function startTest(now = new Date('2026-12-01T10:00:00Z')) {
  const product = await createProduct(founderId, {
    name: 'Desk lamp clip',
    pitch: 'Clips any lamp to a shelf',
    description: '',
    audience: 'students in small rooms',
    category: 'Home',
    kind: 'PHYSICAL',
    priceCents: 1200,
    currency: 'EUR',
  });
  const test = await launchTest(
    founderId,
    { launchKey: `k-${product.id}`, productId: product.id, channelKeys: ['vinted', 'facebook-marketplace'], hypothesis: 'I believe students will pay €12.', minSales: 3, minViews: 50, days: 7 },
    now,
  );
  return { product, test, now };
}

describe('market test service', () => {
  it('launches once, locks the rule, and schedules day-1 feedback and the end', async () => {
    const { product, test } = await startTest();
    const again = await launchTest(founderId, { launchKey: `k-${product.id}`, productId: product.id, channelKeys: ['vinted'], hypothesis: '', minSales: 1, minViews: 0, days: 1 });
    expect(again.id).toBe(test.id);
    expect(await db.experiment.count()).toBe(1);
    expect(test.status).toBe('RUNNING');
    expect(test.lockedAt).not.toBeNull();
    const jobs = await db.job.findMany({ orderBy: { runAt: 'asc' } });
    expect(jobs.map((j) => j.type)).toEqual(['report.snapshot', 'test.close']);
    expect(jobs[0].runAt.toISOString()).toBe('2026-12-02T10:00:00.000Z');
    expect((await getTest(founderId, test.id)).placements).toHaveLength(2);
  });

  it('refuses channels that do not take the product type', async () => {
    const product = await createProduct(founderId, { name: 'Notes', pitch: '', description: '', audience: '', category: '', kind: 'DIGITAL', priceCents: 500, currency: 'EUR' });
    await expect(launchTest(founderId, { launchKey: 'x', productId: product.id, channelKeys: ['vinted'], hypothesis: '', minSales: 1, minViews: 0, days: 3 })).rejects.toBeInstanceOf(RuleError);
  });

  it('keeps each founder to their own tests', async () => {
    const { test } = await startTest();
    await expect(getTest(otherId, test.id)).rejects.toThrow();
    await expect(logSale(otherId, test.id, { placementId: null, quantity: 1, amountCents: 100, feeCents: 0, soldAt: new Date('2026-12-01T12:00:00Z') })).rejects.toThrow();
  });

  it('writes day-1 feedback that names where it sold most, once', async () => {
    const { test, now } = await startTest();
    const full = await getTest(founderId, test.id);
    const vinted = full.placements.find((p) => p.channel.key === 'vinted')!;
    const fbm = full.placements.find((p) => p.channel.key === 'facebook-marketplace')!;
    await markListed(founderId, vinted.id, 'https://example.test/listing/1', now);
    await markListed(founderId, fbm.id, null, now);
    await logSale(founderId, test.id, { placementId: vinted.id, quantity: 1, amountCents: 1200, feeCents: 0, soldAt: new Date('2026-12-01T15:00:00Z') });
    await logSale(founderId, test.id, { placementId: vinted.id, quantity: 1, amountCents: 1200, feeCents: 0, soldAt: new Date('2026-12-01T18:00:00Z') });
    await logSale(founderId, test.id, { placementId: fbm.id, quantity: 1, amountCents: 1200, feeCents: 0, soldAt: new Date('2026-12-01T20:00:00Z') });
    await logStats(founderId, vinted.id, { views: 90, likes: 3, messages: 1 }, new Date('2026-12-01T21:00:00Z'));

    await writeSnapshot(test.id, 1, new Date('2026-12-02T10:00:05Z'));
    await writeSnapshot(test.id, 1, new Date('2026-12-02T10:00:09Z'));
    expect(await db.reportSnapshot.count()).toBe(1);
    const note = await db.notification.findFirstOrThrow({ where: { userId: founderId } });
    expect(note.title).toBe('Desk lamp clip: day 1 feedback');
    expect(note.body).toContain('most on Vinted (2)');

    const { report, snapshots } = await reportForFounder(founderId, test.id, new Date('2026-12-02T12:00:00Z'));
    expect(snapshots[0].report.best?.channelName).toBe('Vinted');
    expect(report.verdict.kind).toBe('TARGET_MET');
  });

  it('imports a marketplace CSV once and ignores sales outside the test dates', async () => {
    const { test } = await startTest();
    const placement = (await getTest(founderId, test.id)).placements[0];
    const csv = 'Order ID,Sale Date,Quantity,Order Total,Fee\nV1,2026-12-01,1,12.00,0\nV2,2026-12-03,2,24.00,0.80\nV0,2026-11-01,1,12.00,0';
    expect(await importSales(founderId, placement.id, csv)).toMatchObject({ imported: 2, outside: 1, duplicates: 0 });
    expect(await importSales(founderId, placement.id, csv)).toMatchObject({ imported: 0, duplicates: 2 });
    expect(await db.order.count({ where: { source: 'IMPORTED' } })).toBe(2);
  });
});
