import { NextResponse } from 'next/server';
import { databaseOk, workerStatus } from '@/server/system';

export const dynamic = 'force-dynamic';

/** Used by the launcher to know when the app is up, and by the admin page. */
export async function GET() {
  const dbOk = await databaseOk();
  const worker = dbOk ? await workerStatus() : { online: false, beatAt: null, processed: 0 };
  return NextResponse.json({
    app: 'test-market',
    ok: dbOk,
    database: dbOk,
    worker: { online: worker.online, lastBeat: worker.beatAt, processed: worker.processed },
    time: new Date().toISOString(),
  });
}
