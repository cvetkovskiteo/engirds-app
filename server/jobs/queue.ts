import type { Job } from '@prisma/client';
import { db } from '@/lib/db';

/**
 * Database-backed job queue. The worker (worker/index.ts) claims and runs jobs.
 * Part 2 uses it for scheduled posting and retries.
 *
 * Guarantees:
 * - a job runs on one worker at a time (claim = conditional update on status);
 * - `dedupeKey` makes enqueueing idempotent (same key → same job);
 * - failures retry with exponential backoff until maxAttempts, then FAILED;
 * - jobs left RUNNING by a crashed worker are released after STALE_MS.
 */

export const STALE_MS = 5 * 60 * 1000;

export type EnqueueOptions = {
  runAt?: Date;
  dedupeKey?: string;
  maxAttempts?: number;
};

export async function enqueue(type: string, payload: unknown = {}, opts: EnqueueOptions = {}): Promise<Job> {
  if (opts.dedupeKey) {
    const existing = await db.job.findUnique({ where: { dedupeKey: opts.dedupeKey } });
    if (existing) return existing;
  }
  try {
    return await db.job.create({
      data: {
        type,
        payload: JSON.stringify(payload ?? {}),
        runAt: opts.runAt ?? new Date(),
        dedupeKey: opts.dedupeKey ?? null,
        maxAttempts: opts.maxAttempts ?? 5,
      },
    });
  } catch (err) {
    // Two callers raced on the same dedupeKey: return the winner's job.
    if (opts.dedupeKey && typeof err === 'object' && err && 'code' in err && err.code === 'P2002') {
      const existing = await db.job.findUnique({ where: { dedupeKey: opts.dedupeKey } });
      if (existing) return existing;
    }
    throw err;
  }
}

/** Delay before the next try, after `attempts` failed tries: 5s, 10s, 20s, ... capped at 30 min. */
export function backoffMs(attempts: number): number {
  return Math.min(30 * 60 * 1000, 5000 * 2 ** Math.max(0, attempts - 1));
}

/** Claims the next due job for this worker, or returns null. */
export async function claimNext(workerId: string, now = new Date()): Promise<Job | null> {
  for (let tries = 0; tries < 3; tries++) {
    const candidate = await db.job.findFirst({
      where: { status: 'PENDING', runAt: { lte: now } },
      orderBy: [{ runAt: 'asc' }, { createdAt: 'asc' }],
    });
    if (!candidate) return null;
    const claimed = await db.job.updateMany({
      where: { id: candidate.id, status: 'PENDING' },
      data: { status: 'RUNNING', lockedAt: now, lockedBy: workerId, attempts: { increment: 1 } },
    });
    if (claimed.count === 1) return db.job.findUnique({ where: { id: candidate.id } });
    // Another worker took it first; try the next one.
  }
  return null;
}

export async function completeJob(id: string, result?: unknown, now = new Date()) {
  return db.job.update({
    where: { id },
    data: {
      status: 'DONE',
      finishedAt: now,
      lockedAt: null,
      lockedBy: null,
      lastError: null,
      result: result === undefined ? null : JSON.stringify(result),
    },
  });
}

export async function failJob(job: Pick<Job, 'id' | 'attempts' | 'maxAttempts'>, error: unknown, now = new Date()) {
  const message = error instanceof Error ? error.message : String(error);
  const giveUp = job.attempts >= job.maxAttempts;
  return db.job.update({
    where: { id: job.id },
    data: giveUp
      ? { status: 'FAILED', finishedAt: now, lockedAt: null, lockedBy: null, lastError: message.slice(0, 2000) }
      : {
          status: 'PENDING',
          runAt: new Date(now.getTime() + backoffMs(job.attempts)),
          lockedAt: null,
          lockedBy: null,
          lastError: message.slice(0, 2000),
        },
  });
}

/** Releases jobs whose worker died mid-run. */
export async function releaseStale(now = new Date()) {
  const res = await db.job.updateMany({
    where: { status: 'RUNNING', lockedAt: { lt: new Date(now.getTime() - STALE_MS) } },
    data: { status: 'PENDING', lockedAt: null, lockedBy: null },
  });
  return res.count;
}

export async function queueCounts() {
  const rows = await db.job.groupBy({ by: ['status'], _count: { _all: true } });
  const counts = { PENDING: 0, RUNNING: 0, DONE: 0, FAILED: 0 };
  for (const r of rows) counts[r.status] = r._count._all;
  return counts;
}

export function parsePayload<T = Record<string, unknown>>(job: Pick<Job, 'payload'>): T {
  try {
    return JSON.parse(job.payload) as T;
  } catch {
    return {} as T;
  }
}
