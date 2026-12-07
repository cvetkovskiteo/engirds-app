import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { requireRole } from '@/lib/auth/session';
import { queueCounts } from '@/server/jobs/queue';
import { workerStatus } from '@/server/system';
import { queuePingAction } from '@/app/(cinematic)/actions';
import { SignOutButton } from '@/components/shell/SignOutButton';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminPage() {
  const admin = await requireRole('ADMIN');
  const [users, counts, worker, recent] = await Promise.all([
    db.user.findMany({ include: { roles: true }, orderBy: { createdAt: 'asc' } }),
    queueCounts(),
    workerStatus(),
    db.job.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
  ]);
  return (
    <div style={{ padding: 'var(--space-9) var(--space-8)', display: 'grid', gap: 'var(--space-5)' }}>
      <div>
        <p className="label">Signed in as {admin.name}</p>
        <h1 style={{ fontSize: 'var(--text-3xl)', margin: 'var(--space-3) 0' }}>Admin</h1>
        <SignOutButton />
      </div>
      <section className="glass" style={{ borderRadius: 'var(--radius-card)', padding: 'var(--space-5)' }}>
        <p className="label">Worker</p>
        <p style={{ margin: 'var(--space-2) 0' }} data-testid="worker-status">
          {worker.online ? 'Running' : 'Not running'}
          {worker.beatAt ? `, last heartbeat ${worker.beatAt.toLocaleTimeString('en-GB')}` : ''}, {worker.processed} {worker.processed === 1 ? 'job' : 'jobs'} processed since start
        </p>
        <p className="tabular" style={{ color: 'var(--white-60)', marginBottom: 'var(--space-3)' }}>
          Queue: {counts.PENDING} pending, {counts.RUNNING} running, {counts.DONE} done, {counts.FAILED} failed
        </p>
        <form action={queuePingAction}>
          <Button type="submit" size="sm" icon="bolt">
            Queue a test job
          </Button>
        </form>
        <ul style={{ marginTop: 'var(--space-3)', color: 'var(--white-60)', fontSize: 'var(--text-sm)' }}>
          {recent.map((j) => (
            <li key={j.id} className="tabular">
              {j.type}: {j.status} ({j.attempts} attempt{j.attempts === 1 ? '' : 's'})
            </li>
          ))}
        </ul>
      </section>
      <section className="glass" style={{ borderRadius: 'var(--radius-card)', padding: 'var(--space-5)' }}>
        <p className="label">Accounts</p>
        <ul style={{ marginTop: 'var(--space-3)' }}>
          {users.map((u) => (
            <li key={u.id}>
              {u.name} ({u.email}): {u.roles.map((r) => r.role.toLowerCase()).join(', ')}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
