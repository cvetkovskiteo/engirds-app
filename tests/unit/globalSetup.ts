import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

/** Fresh, migrated SQLite database for each unit-test run (prisma/test.db). */
export default function setup() {
  for (const suffix of ['', '-journal', '-wal', '-shm']) rmSync(`prisma/test.db${suffix}`, { force: true });
  execSync('npx prisma migrate deploy', {
    stdio: 'ignore',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
