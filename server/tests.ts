import { randomInt } from 'node:crypto';
import type { DataMode, Prisma, ProductKind } from '@prisma/client';
import { db } from '@/lib/db';
import { enqueue } from '@/server/jobs/queue';
import { updatePreferences } from '@/server/preferences';
import { readSalesCsv } from '@/server/reports/csv';

/**
 * Market tests, start to finish: save a product, launch a test on several channels
 * (rule locked at launch), mark listings as posted, log sales and views, import sales,
 * and record a decision. Every function checks that the founder owns the record.
 */

export class NotFoundError extends Error {}
export class RuleError extends Error {}

const DAY_MS = 24 * 60 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export type ProductInput = {
  name: string;
  pitch: string;
  description: string;
  audience: string;
  category: string;
  kind: ProductKind;
  priceCents: number;
  currency: string;
};

export async function createProduct(founderId: string, input: ProductInput) {
  return db.product.create({ data: { founderId, ...input } });
}

export async function productForFounder(founderId: string, productId: string) {
  const product = await db.product.findFirst({ where: { id: productId, founderId }, include: { images: { orderBy: { position: 'asc' } } } });
  if (!product) throw new NotFoundError('Product not found');
  return product;
}

export async function listProducts(founderId: string) {
  return db.product.findMany({
    where: { founderId },
    orderBy: { createdAt: 'desc' },
    include: { images: { orderBy: { position: 'asc' }, take: 1 }, _count: { select: { experiments: true } } },
  });
}

export async function listChannels() {
  return db.channel.findMany({ orderBy: { position: 'asc' } });
}

function shortCodeFor(name: string): string {
  const stem = name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4).padEnd(2, 'X');
  let tail = '';
  for (let i = 0; i < 3; i++) tail += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `${stem}${tail}`;
}

export type LaunchInput = {
  launchKey: string;
  productId: string;
  channelKeys: string[];
  hypothesis: string;
  minSales: number;
  minViews: number;
  days: number;
};

/**
 * Launches a test once. A repeated call with the same launchKey (double click, retry)
 * returns the first test. Freezes the offer, locks the rule, creates one placement per
 * channel and schedules the day-1 feedback and the end of the test.
 */
export async function launchTest(founderId: string, input: LaunchInput, now = new Date()) {
  const existing = await db.experiment.findUnique({ where: { launchKey: input.launchKey } });
  if (existing) {
    if (existing.founderId !== founderId) throw new NotFoundError('Test not found');
    return existing;
  }
  const product = await productForFounder(founderId, input.productId);
  const keys = [...new Set(input.channelKeys)];
  if (keys.length === 0) throw new RuleError('Pick at least one place to sell.');
  const channels = await db.channel.findMany({ where: { key: { in: keys } } });
  if (channels.length !== keys.length) throw new RuleError('One of the chosen places is not available.');
  const unfit = channels.filter((c) => !c.accepts.split(',').includes(product.kind));
  if (unfit.length) throw new RuleError(`${unfit.map((c) => c.name).join(', ')} does not take this kind of product.`);
  if (input.minSales < 1 || input.days < 1 || input.days > 90 || input.minViews < 0) throw new RuleError('Check the goal numbers.');

  const startAt = now;
  const endAt = new Date(now.getTime() + input.days * DAY_MS);
  let experiment;
  try {
    experiment = await db.$transaction(async (tx) => {
      const version = await tx.offerVersion.create({
        data: {
          productId: product.id,
          priceCents: product.priceCents,
          currency: product.currency,
          snapshot: JSON.stringify({
            name: product.name,
            pitch: product.pitch,
            description: product.description,
            audience: product.audience,
            category: product.category,
            kind: product.kind,
            priceCents: product.priceCents,
            currency: product.currency,
            imageIds: product.images.map((i) => i.id),
          }),
        },
      });
      const exp = await tx.experiment.create({
        data: {
          founderId,
          productId: product.id,
          offerVersionId: version.id,
          name: `${product.name} test`,
          hypothesis: input.hypothesis.trim(),
          minSales: input.minSales,
          minViews: input.minViews,
          days: input.days,
          currency: product.currency,
          mode: 'LIVE',
          status: 'RUNNING',
          launchKey: input.launchKey,
          startAt,
          endAt,
          lockedAt: now,
        },
      });
      for (const [i, c] of channels.entries()) {
        await tx.placement.create({
          data: { experimentId: exp.id, channelId: c.id, status: 'PREPARED', shortCode: `${shortCodeFor(product.name)}${i}` },
        });
      }
      return exp;
    });
  } catch (err) {
    // Two clicks raced on the same launch key: return the winner.
    if (typeof err === 'object' && err && 'code' in err && err.code === 'P2002') {
      const winner = await db.experiment.findUnique({ where: { launchKey: input.launchKey } });
      if (winner && winner.founderId === founderId) return winner;
    }
    throw err;
  }

  await enqueue('report.snapshot', { experimentId: experiment.id, day: 1 }, { runAt: new Date(startAt.getTime() + DAY_MS), dedupeKey: `report:${experiment.id}:1` });
  await enqueue('test.close', { experimentId: experiment.id }, { runAt: endAt, dedupeKey: `close:${experiment.id}` });
  await updatePreferences(founderId, { dataMode: 'LIVE' });
  return experiment;
}

const testInclude = {
  offerVersion: true,
  product: { include: { images: { orderBy: { position: 'asc' } } } },
  placements: { include: { channel: true, stats: { orderBy: { at: 'desc' } } }, orderBy: { createdAt: 'asc' } },
  orders: { orderBy: { soldAt: 'desc' } },
  snapshots: { orderBy: { day: 'asc' } },
  decisions: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.ExperimentInclude;

export type FullTest = Prisma.ExperimentGetPayload<{ include: typeof testInclude }>;

export async function getTest(founderId: string, id: string): Promise<FullTest> {
  const t = await db.experiment.findFirst({ where: { id, founderId }, include: testInclude });
  if (!t) throw new NotFoundError('Test not found');
  return t;
}

export async function getTestById(id: string): Promise<FullTest | null> {
  return db.experiment.findUnique({ where: { id }, include: testInclude });
}

export async function listTests(founderId: string, mode?: DataMode) {
  return db.experiment.findMany({
    where: { founderId, ...(mode ? { mode } : {}) },
    orderBy: { createdAt: 'desc' },
    include: testInclude,
  });
}

async function placementForFounder(founderId: string, placementId: string) {
  const p = await db.placement.findFirst({ where: { id: placementId, experiment: { founderId } }, include: { experiment: true } });
  if (!p) throw new NotFoundError('Placement not found');
  return p;
}

export async function markListed(founderId: string, placementId: string, listingUrl: string | null, now = new Date()) {
  const p = await placementForFounder(founderId, placementId);
  if (p.experiment.status !== 'RUNNING') throw new RuleError('This test has ended.');
  return db.placement.update({
    where: { id: p.id },
    data: { status: 'PUBLISHED', listingUrl: listingUrl || null, listedAt: p.listedAt ?? now },
  });
}

export type SaleInput = { placementId: string | null; quantity: number; amountCents: number; feeCents: number; soldAt: Date; note?: string | null };

export async function logSale(founderId: string, experimentId: string, input: SaleInput) {
  const exp = await db.experiment.findFirst({ where: { id: experimentId, founderId } });
  if (!exp || !exp.startAt || !exp.endAt) throw new NotFoundError('Test not found');
  if (input.placementId) {
    const p = await db.placement.findFirst({ where: { id: input.placementId, experimentId } });
    if (!p) throw new NotFoundError('Placement not found');
  }
  if (input.soldAt.getTime() < exp.startAt.getTime() - 60_000) throw new RuleError('This sale is before the test started.');
  if (input.soldAt > exp.endAt) throw new RuleError('This sale is after the test ended, so it does not count.');
  if (input.quantity < 1 || input.amountCents <= 0 || input.feeCents < 0) throw new RuleError('Check the amount and quantity.');
  return db.order.create({
    data: {
      experimentId,
      placementId: input.placementId,
      source: 'MANUAL',
      quantity: input.quantity,
      amountCents: input.amountCents,
      feeCents: input.feeCents,
      currency: exp.currency,
      mode: exp.mode,
      soldAt: input.soldAt,
      note: input.note?.trim() || null,
    },
  });
}

/** Views, likes and messages so far, copied from the marketplace (the latest entry counts). */
export async function logStats(founderId: string, placementId: string, input: { views: number; likes: number; messages: number }, now = new Date()) {
  const p = await placementForFounder(founderId, placementId);
  const clean = (n: number) => Math.max(0, Math.min(10_000_000, Math.round(n || 0)));
  return db.placementStat.create({
    data: { placementId: p.id, views: clean(input.views), likes: clean(input.likes), messages: clean(input.messages), at: now },
  });
}

export async function refundOrder(founderId: string, orderId: string) {
  const o = await db.order.findFirst({ where: { id: orderId, experiment: { founderId } } });
  if (!o) throw new NotFoundError('Sale not found');
  return db.order.update({ where: { id: o.id }, data: { refundedCents: o.amountCents } });
}

/** Removes a sale logged by mistake (manual entries only; imports are undone by re-importing). */
export async function deleteManualOrder(founderId: string, orderId: string) {
  const o = await db.order.findFirst({ where: { id: orderId, experiment: { founderId }, source: 'MANUAL' } });
  if (!o) throw new NotFoundError('Sale not found');
  await db.order.delete({ where: { id: o.id } });
}

export type ImportResult = { imported: number; duplicates: number; skipped: number; outside: number; problem: string | null };

/** Imports a marketplace sales CSV into one placement. Importing the same file twice adds nothing. */
export async function importSales(founderId: string, placementId: string, csvText: string): Promise<ImportResult> {
  const p = await placementForFounder(founderId, placementId);
  const exp = p.experiment;
  const parsed = readSalesCsv(csvText);
  if (parsed.problem && parsed.sales.length === 0) return { imported: 0, duplicates: 0, skipped: parsed.skipped, outside: 0, problem: parsed.problem };
  let imported = 0;
  let duplicates = 0;
  let outside = 0;
  const existing = new Set(
    (await db.order.findMany({ where: { placementId: p.id, externalId: { not: null } }, select: { externalId: true } })).map((o) => o.externalId),
  );
  for (const s of parsed.sales) {
    if (existing.has(s.externalId)) {
      duplicates += 1;
      continue;
    }
    const day = 24 * 60 * 60 * 1000;
    // Exports often hold only a date: accept the whole launch day and the end day.
    if (!exp.startAt || !exp.endAt || s.soldAt.getTime() < exp.startAt.getTime() - day || s.soldAt.getTime() > exp.endAt.getTime() + day) {
      outside += 1;
      continue;
    }
    const soldAt = new Date(Math.min(Math.max(s.soldAt.getTime(), exp.startAt.getTime()), exp.endAt.getTime()));
    await db.order.create({
      data: {
        experimentId: exp.id,
        placementId: p.id,
        source: 'IMPORTED',
        externalId: s.externalId,
        quantity: s.quantity,
        amountCents: s.amountCents,
        feeCents: s.feeCents,
        currency: exp.currency,
        mode: exp.mode,
        soldAt,
      },
    });
    existing.add(s.externalId);
    imported += 1;
  }
  return { imported, duplicates, skipped: parsed.skipped, outside, problem: null };
}

export const DECISIONS = {
  CONTINUE: 'Continue',
  CHANGE_OFFER: 'Change the offer',
  NEW_AUDIENCE: 'Test another audience',
  STOP: 'Stop',
} as const;
export type DecisionChoice = keyof typeof DECISIONS;

export async function recordDecision(founderId: string, experimentId: string, choice: DecisionChoice, reason: string | null) {
  const exp = await db.experiment.findFirst({ where: { id: experimentId, founderId } });
  if (!exp) throw new NotFoundError('Test not found');
  return db.decision.create({ data: { experimentId, choice, reason: reason?.trim() || null } });
}

/** Ends a test: no more sales count after this moment. Used by the founder and by the worker. */
export async function closeTest(experimentId: string, now = new Date()) {
  const exp = await db.experiment.findUnique({ where: { id: experimentId } });
  if (!exp || exp.status === 'CLOSED') return exp;
  const endAt = exp.endAt && exp.endAt < now ? exp.endAt : now;
  return db.experiment.update({ where: { id: exp.id }, data: { status: 'CLOSED', endAt } });
}

export async function endTestNow(founderId: string, experimentId: string) {
  const exp = await db.experiment.findFirst({ where: { id: experimentId, founderId } });
  if (!exp) throw new NotFoundError('Test not found');
  await closeTest(exp.id);
  await enqueue('test.close', { experimentId: exp.id }, { dedupeKey: `close-now:${exp.id}` });
}
