/** Seed local demo accounts only when a private DEMO_PASSWORD is configured. */
import '../worker/env';
import { db } from '../lib/db';
import { hashPassword, verifyPassword } from '../lib/auth/password';
import type { AppRole } from '../lib/auth/roles';
import { DEMO_PASSWORD } from './demoPassword';
import { channelCatalog } from '../lib/channels';
import { writeSnapshot } from '../server/reports';


const demoUsers: { email: string; name: string; roles: AppRole[] }[] = [
  { email: 'mila@demo.test', name: 'Mila', roles: ['FOUNDER'] },
  { email: 'jonas@demo.test', name: 'Jonas', roles: ['PARTNER'] },
  { email: 'admin@demo.test', name: 'Admin', roles: ['ADMIN'] },
  { email: 'alex@demo.test', name: 'Alex', roles: ['FOUNDER', 'PARTNER'] },
];

async function main() {
  if ((process.env.DATABASE_URL ?? '').startsWith('file:')) {
    // WAL lets the web server and the worker read and write SQLite at the same time.
    await db.$queryRawUnsafe('PRAGMA journal_mode=WAL;');
  }

  if (DEMO_PASSWORD) {
    let created = 0;
    for (const u of demoUsers) {
      const existing = await db.user.findUnique({ where: { email: u.email }, include: { roles: true } });
      if (!existing) {
        await db.user.create({
          data: {
            email: u.email,
            name: u.name,
            passwordHash: await hashPassword(DEMO_PASSWORD),
            roles: { create: u.roles.map((role) => ({ role })) },
            preference: { create: {} },
          },
        });
        created += 1;
        continue;
      }
      if (!(await verifyPassword(DEMO_PASSWORD, existing.passwordHash))) {
        await db.user.update({ where: { id: existing.id }, data: { passwordHash: await hashPassword(DEMO_PASSWORD) } });
      }
      for (const role of u.roles) {
        if (!existing.roles.some((r) => r.role === role)) {
          await db.userRole.create({ data: { userId: existing.id, role } });
        }
      }
    }
    console.log(`[seed] demo accounts ready (${created} created, ${demoUsers.length - created} already there)`);
    await seedDemoTest();
  } else {
    console.log('[seed] demo accounts skipped (no private demo password configured)');
  }

  for (const [position, c] of channelCatalog.entries()) {
    const data = { ...c, accepts: c.accepts.join(','), position };
    await db.channel.upsert({ where: { key: c.key }, update: data, create: data });
  }
  console.log(`[seed] ${channelCatalog.length} channels ready`);

}

const HOUR = 3600_000;

/**
 * Mila's demo test (mode DEMO, labelled in the interface). Rebuilt on every start so it
 * always shows a test on day 2 with its day-1 feedback ready.
 */
async function seedDemoTest() {
  const mila = await db.user.findUnique({ where: { email: 'mila@demo.test' } });
  if (!mila) return;
  await db.experiment.deleteMany({ where: { founderId: mila.id, mode: 'DEMO' } });
  await db.product.deleteMany({ where: { founderId: mila.id, name: 'Finals planner', experiments: { none: {} } } });
  await db.notification.deleteMany({ where: { userId: mila.id, href: { startsWith: '/app/reports/' }, seenAt: null } });

  const channels = Object.fromEntries((await db.channel.findMany()).map((c) => [c.key, c]));
  const start = new Date(Date.now() - 30 * HOUR);
  const at = (h: number) => new Date(start.getTime() + h * HOUR);
  const product = await db.product.create({
    data: {
      founderId: mila.id,
      name: 'Finals planner',
      pitch: 'A printed A5 planner that turns finals week into a daily plan',
      description: '64 pages: a two-week countdown, one page per exam, and a daily checklist that fits in a pencil case.',
      audience: 'university students before exams',
      category: 'Books and stationery',
      kind: 'PHYSICAL',
      priceCents: 900,
      currency: 'EUR',
    },
  });
  const version = await db.offerVersion.create({
    data: { productId: product.id, priceCents: 900, currency: 'EUR', snapshot: JSON.stringify({ name: product.name, priceCents: 900, currency: 'EUR' }) },
  });
  const exp = await db.experiment.create({
    data: {
      founderId: mila.id,
      productId: product.id,
      offerVersionId: version.id,
      name: 'Finals planner test',
      hypothesis: 'I believe university students before exams will pay €9 for a printed finals planner.',
      minSales: 5,
      minViews: 100,
      days: 7,
      currency: 'EUR',
      mode: 'DEMO',
      status: 'RUNNING',
      startAt: start,
      endAt: at(7 * 24),
      lockedAt: start,
    },
  });
  const plan = [
    { key: 'vinted', listed: true, cost: 0, views: 140, likes: 6, messages: 3, sales: [3, 9, 27] },
    { key: 'facebook-marketplace', listed: true, cost: 0, views: 60, likes: 0, messages: 9, sales: [20] },
    { key: 'etsy', listed: true, cost: 20, views: 45, likes: 2, messages: 0, sales: [] as number[], fee: 0 },
    { key: 'ebay', listed: false, cost: 0, views: 0, likes: 0, messages: 0, sales: [] as number[] },
  ];
  for (const [i, row] of plan.entries()) {
    const placement = await db.placement.create({
      data: {
        experimentId: exp.id,
        channelId: channels[row.key].id,
        status: row.listed ? 'PUBLISHED' : 'PREPARED',
        shortCode: `DEMO${i}${exp.id.slice(-4).toUpperCase()}`,
        listedAt: row.listed ? at(1) : null,
        costCents: row.cost,
      },
    });
    if (row.listed) {
      await db.placementStat.create({ data: { placementId: placement.id, views: Math.round(row.views * 0.7), likes: row.likes, messages: row.messages, at: at(23) } });
      await db.placementStat.create({ data: { placementId: placement.id, views: row.views, likes: row.likes, messages: row.messages, at: at(29) } });
    }
    for (const h of row.sales) {
      await db.order.create({
        data: { experimentId: exp.id, placementId: placement.id, source: 'MANUAL', amountCents: 900, feeCents: 0, currency: 'EUR', mode: 'DEMO', soldAt: at(h) },
      });
    }
  }
  await writeSnapshot(exp.id, 1, at(24));
  console.log('[seed] demo test ready (Mila, day 2, day-1 feedback written)');
}

main()
  .catch((err) => {
    console.error('[seed] failed', err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
