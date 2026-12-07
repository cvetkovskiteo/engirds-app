import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { backoffMs, claimNext, completeJob, enqueue, failJob, releaseStale, STALE_MS } from '@/server/jobs/queue';

beforeEach(async () => {
  await db.job.deleteMany();
});

describe('job queue', () => {
  it('runs a job once and records the result', async () => {
    const job = await enqueue('system.ping', { a: 1 });
    const claimed = await claimNext('w1');
    expect(claimed?.id).toBe(job.id);
    expect(claimed?.status).toBe('RUNNING');
    expect(claimed?.attempts).toBe(1);
    expect(await claimNext('w2')).toBeNull();
    await completeJob(job.id, { ok: true });
    const done = await db.job.findUniqueOrThrow({ where: { id: job.id } });
    expect(done.status).toBe('DONE');
    expect(JSON.parse(done.result ?? '{}')).toEqual({ ok: true });
  });

  it('makes enqueue idempotent with a dedupe key', async () => {
    const a = await enqueue('x', {}, { dedupeKey: 'placement-1:attempt-1' });
    const b = await enqueue('x', {}, { dedupeKey: 'placement-1:attempt-1' });
    expect(a.id).toBe(b.id);
    expect(await db.job.count()).toBe(1);
  });

  it('does not run jobs before their time', async () => {
    const now = new Date('2026-06-01T10:00:00Z');
    await enqueue('x', {}, { runAt: new Date(now.getTime() + 60_000) });
    expect(await claimNext('w1', now)).toBeNull();
    expect(await claimNext('w1', new Date(now.getTime() + 61_000))).not.toBeNull();
  });

  it('retries with backoff, then fails for good', async () => {
    const now = new Date('2026-06-01T10:00:00Z');
    const job = await enqueue('x', {}, { maxAttempts: 2, runAt: now });
    const first = await claimNext('w1', now);
    const retried = await failJob(first!, new Error('boom'), now);
    expect(retried.status).toBe('PENDING');
    expect(retried.runAt.getTime()).toBe(now.getTime() + backoffMs(1));
    const later = new Date(now.getTime() + backoffMs(1));
    const second = await claimNext('w1', later);
    expect(second?.attempts).toBe(2);
    const failed = await failJob(second!, new Error('boom again'), later);
    expect(failed.status).toBe('FAILED');
    expect(failed.lastError).toBe('boom again');
    expect(job.id).toBe(failed.id);
  });

  it('grows backoff exponentially with a cap', () => {
    expect(backoffMs(1)).toBe(5000);
    expect(backoffMs(2)).toBe(10000);
    expect(backoffMs(3)).toBe(20000);
    expect(backoffMs(30)).toBe(30 * 60 * 1000);
  });

  it('releases jobs left running by a crashed worker', async () => {
    const now = new Date('2026-06-01T10:00:00Z');
    await enqueue('x', {}, { runAt: now });
    await claimNext('w1', now);
    expect(await releaseStale(new Date(now.getTime() + STALE_MS - 1000))).toBe(0);
    expect(await releaseStale(new Date(now.getTime() + STALE_MS + 1000))).toBe(1);
    expect((await claimNext('w2', new Date(now.getTime() + STALE_MS + 2000)))?.attempts).toBe(2);
  });
});
