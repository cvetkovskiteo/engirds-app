import type { Job } from '@prisma/client';
import { finishTest, writeSnapshot } from '@/server/reports';

/**
 * Job handlers by type. Part 2 registers publishing jobs here
 * (for example 'placement.publish'). A handler throws to trigger a retry.
 */
export type JobHandler = (payload: Record<string, unknown>, job: Job) => Promise<unknown>;

export const handlers: Record<string, JobHandler> = {
  /** Health check job, queued from the admin page. */
  'system.ping': async (payload) => ({ pong: true, note: payload.note ?? null, at: new Date().toISOString() }),

  /** Day-N feedback (scheduled 24 hours after launch for day 1). */
  'report.snapshot': async (payload) => {
    const snap = await writeSnapshot(String(payload.experimentId), Number(payload.day ?? 1));
    return { snapshot: snap?.id ?? null };
  },

  /** End of a test: no new sales count, the final report is frozen. */
  'test.close': async (payload) => {
    const snap = await finishTest(String(payload.experimentId));
    return { snapshot: snap?.id ?? null };
  },
};

export function getHandler(type: string): JobHandler | undefined {
  return handlers[type];
}
