#!/usr/bin/env node
/**
 * Starts an isolated copy of Test Market for the Playwright tests:
 * its own SQLite file (prisma/e2e.db), its own build folder (.next-e2e) and port 3100,
 * so it never touches the database or the server you use day to day.
 * Production build (rebuilt only when code changed), so zoom timings match the real app.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { needsBuild } from './build-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

const PORT = process.env.E2E_PORT || '3100';
const DIST = '.next-e2e';
const portableBin = path.join(root, '.runtime', 'node', 'bin');
const env = {
  ...process.env,
  PATH: existsSync(portableBin) ? `${portableBin}${path.delimiter}${process.env.PATH}` : process.env.PATH,
  DATABASE_URL: 'file:./e2e.db',
  NEXT_DIST_DIR: DIST,
  APP_URL: `http://localhost:${PORT}`,
  NEXT_TELEMETRY_DISABLED: '1',
};

function run(cmd, args) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', env });
  if (res.status !== 0) {
    console.error(`[e2e] ${cmd} ${args.join(' ')} failed`);
    process.exit(res.status ?? 1);
  }
}

run('npx', ['prisma', 'migrate', 'deploy']);
run('npx', ['tsx', 'prisma/seed.ts']);
if (needsBuild(root, DIST)) run('npx', ['next', 'build']);

const web = spawn('npx', ['next', 'start', '-p', PORT], { stdio: 'inherit', env: { ...env, NODE_ENV: 'production' } });
const stop = () => web.kill('SIGTERM');
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
web.on('exit', (code) => process.exit(code ?? 0));
