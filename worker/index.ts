import './env';
import { db } from '@/lib/db';
import { claimNext, completeJob, failJob, parsePayload, releaseStale } from '@/server/jobs/queue';
import { getHandler } from '@/server/jobs/handlers';
import { HEARTBEAT_ID } from '@/server/system';

/**
 * Test Market worker. Polls the Job table, runs handlers, retries with backoff,
 * and writes a heartbeat so the app can show it is running.
 */
const POLL_MS = 2000;
const HEARTBEAT_MS = 10_000;
const JOB_TIMEOUT_MS = 60_000;
const workerId = `worker-${process.pid}`;

let running = true;
let processed = 0;
const startedAt = new Date();

function log(message: string) {
  console.log(`[worker] ${new Date().toISOString().slice(11, 19)} ${message}`);
}

async function heartbeat() {
  const now = new Date();
  await db.workerHeartbeat.upsert({
    where: { id: HEARTBEAT_ID },
    update: { pid: process.pid, beatAt: now, processed, startedAt },
    create: { id: HEARTBEAT_ID, pid: process.pid, startedAt, beatAt: now, processed },
  });
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timed out after ${ms / 1000}s`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

async function runOnce(): Promise<boolean> {
  const job = await claimNext(workerId);
  if (!job) return false;
  const handler = getHandler(job.type);
  if (!handler) {
    await failJob({ ...job, attempts: job.maxAttempts }, new Error(`No handler for job type "${job.type}"`));
    log(`job ${job.id} (${job.type}) has no handler, marked FAILED`);
    return true;
  }
  try {
    const result = await withTimeout(handler(parsePayload(job), job), JOB_TIMEOUT_MS);
    await completeJob(job.id, result);
    processed += 1;
    log(`job ${job.id} (${job.type}) done`);
  } catch (err) {
    const updated = await failJob(job, err);
    log(`job ${job.id} (${job.type}) failed: ${err instanceof Error ? err.message : err} → ${updated.status}`);
  }
  return true;
}

async function main() {
  log(`started (${workerId})`);
  await heartbeat();
  const released = await releaseStale();
  if (released) log(`released ${released} stale job(s)`);
  const beat = setInterval(() => {
    heartbeat().catch((e) => log(`heartbeat failed: ${e.message}`));
  }, HEARTBEAT_MS);

  while (running) {
    let worked = false;
    try {
      worked = await runOnce();
    } catch (err) {
      log(`loop error: ${err instanceof Error ? err.message : err}`);
    }
    if (!worked) await new Promise((r) => setTimeout(r, POLL_MS));
  }
  clearInterval(beat);
  await db.$disconnect();
  log('stopped');
}

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    running = false;
  });
}

main().catch((err) => {
  console.error('[worker] fatal', err);
  process.exit(1);
});
