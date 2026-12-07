'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/session';
import {
  createProduct,
  DECISIONS,
  deleteManualOrder,
  endTestNow,
  importSales,
  launchTest,
  logSale,
  logStats,
  markListed,
  NotFoundError,
  recordDecision,
  refundOrder,
  RuleError,
  type ImportResult,
} from '@/server/tests';
import { markNotificationsSeen } from '@/server/reports';

/** Server actions for the start-to-finish test flow. All business logic lives in /server. */
export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: (founderId: string) => Promise<T>): Promise<Result<T>> {
  const user = await requireRole('FOUNDER');
  try {
    const data = await fn(user.id);
    revalidatePath('/', 'layout');
    return { ok: true, data };
  } catch (err) {
    if (err instanceof RuleError || err instanceof NotFoundError) return { ok: false, error: err.message };
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? 'Check the form.' };
    console.error('[tests] action failed', err);
    return { ok: false, error: 'Something went wrong. Try again.' };
  }
}

const cents = (euros: number) => Math.round(euros * 100);
const CURRENCIES = ['EUR', 'USD', 'GBP', 'MKD', 'CHF', 'PLN', 'SEK'] as const;

const productSchema = z.object({
  name: z.string().trim().min(1, 'Give the product a name.').max(80, 'Keep the name under 80 characters.'),
  pitch: z.string().trim().min(1, 'Add one sentence about what it does.').max(160, 'Keep the pitch under 160 characters.'),
  description: z.string().trim().max(2000).default(''),
  audience: z.string().trim().max(160).default(''),
  category: z.string().trim().max(80).default(''),
  kind: z.enum(['PHYSICAL', 'DIGITAL', 'PILOT']),
  price: z.number({ message: 'Set a price.' }).positive('Set a price above zero.').max(100_000),
  currency: z.enum(CURRENCIES),
});
export type ProductFields = z.input<typeof productSchema>;

export async function createProductAction(input: ProductFields): Promise<Result<{ productId: string }>> {
  return run(async (founderId) => {
    const p = productSchema.parse(input);
    const { price, ...fields } = p;
    const product = await createProduct(founderId, { ...fields, priceCents: cents(price) });
    return { productId: product.id };
  });
}

const launchSchema = z.object({
  launchKey: z.string().min(8).max(80),
  productId: z.string().min(1),
  channelKeys: z.array(z.string()).min(1, 'Pick at least one place to sell.').max(20),
  hypothesis: z.string().trim().min(1, 'Write what you believe.').max(400),
  minSales: z.number().int().min(1, 'Aim for at least 1 sale.').max(10_000),
  minViews: z.number().int().min(0).max(10_000_000),
  days: z.number().int().min(1, 'A test runs at least 1 day.').max(90, 'Keep a test to 90 days or less.'),
});

export async function launchTestAction(input: z.input<typeof launchSchema>): Promise<Result<{ id: string }>> {
  return run(async (founderId) => {
    const t = await launchTest(founderId, launchSchema.parse(input));
    return { id: t.id };
  });
}

export async function markListedAction(placementId: string, url: string): Promise<Result> {
  return run(async (founderId) => {
    const clean = url.trim();
    if (clean && !/^https?:\/\/\S+$/i.test(clean)) throw new RuleError('Paste the full listing link, starting with https://');
    await markListed(founderId, placementId, clean || null);
    return null;
  });
}

const saleSchema = z.object({
  experimentId: z.string().min(1),
  placementId: z.string().min(1).nullable(),
  quantity: z.number().int().min(1).max(10_000),
  amount: z.number().positive('Enter what the buyer paid.').max(1_000_000),
  fee: z.number().min(0).max(1_000_000),
  soldAt: z.string().min(1),
  note: z.string().max(300).optional(),
});

export async function logSaleAction(input: z.input<typeof saleSchema>): Promise<Result> {
  return run(async (founderId) => {
    const s = saleSchema.parse(input);
    const soldAt = new Date(s.soldAt);
    if (Number.isNaN(soldAt.getTime())) throw new RuleError('Check the date and time of the sale.');
    await logSale(founderId, s.experimentId, { placementId: s.placementId, quantity: s.quantity, amountCents: cents(s.amount), feeCents: cents(s.fee), soldAt, note: s.note });
    return null;
  });
}

const statsSchema = z.object({ placementId: z.string().min(1), views: z.number().min(0), likes: z.number().min(0), messages: z.number().min(0) });

export async function logStatsAction(input: z.input<typeof statsSchema>): Promise<Result> {
  return run(async (founderId) => {
    const s = statsSchema.parse(input);
    await logStats(founderId, s.placementId, s);
    return null;
  });
}

export async function importSalesAction(placementId: string, csv: string): Promise<Result<ImportResult>> {
  return run(async (founderId) => {
    if (csv.length > 900_000) throw new RuleError('That file is too big. Export a shorter date range.');
    return importSales(founderId, placementId, csv);
  });
}

export async function refundOrderAction(orderId: string): Promise<Result> {
  return run(async (founderId) => {
    await refundOrder(founderId, orderId);
    return null;
  });
}

export async function deleteOrderAction(orderId: string): Promise<Result> {
  return run(async (founderId) => {
    await deleteManualOrder(founderId, orderId);
    return null;
  });
}

export async function endTestAction(experimentId: string): Promise<Result> {
  return run(async (founderId) => {
    await endTestNow(founderId, experimentId);
    return null;
  });
}

const decisionSchema = z.object({
  experimentId: z.string().min(1),
  choice: z.enum(Object.keys(DECISIONS) as [keyof typeof DECISIONS, ...(keyof typeof DECISIONS)[]]),
  reason: z.string().max(300).nullable(),
});

export async function recordDecisionAction(input: z.input<typeof decisionSchema>): Promise<Result> {
  return run(async (founderId) => {
    const d = decisionSchema.parse(input);
    await recordDecision(founderId, d.experimentId, d.choice, d.reason);
    return null;
  });
}

export async function markNotificationsSeenAction(ids: string[]): Promise<Result> {
  const user = await requireRole('FOUNDER');
  await markNotificationsSeen(user.id, ids.slice(0, 20));
  return { ok: true, data: null };
}
