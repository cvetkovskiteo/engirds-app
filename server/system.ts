import { db } from '@/lib/db';

export const HEARTBEAT_ID = 'main';
export const WORKER_ONLINE_MS = 30 * 1000;

export async function workerStatus(now = new Date()) {
  const hb = await db.workerHeartbeat.findUnique({ where: { id: HEARTBEAT_ID } });
  if (!hb) return { online: false, beatAt: null as Date | null, processed: 0 };
  return { online: now.getTime() - hb.beatAt.getTime() < WORKER_ONLINE_MS, beatAt: hb.beatAt, processed: hb.processed };
}

export async function databaseOk(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
