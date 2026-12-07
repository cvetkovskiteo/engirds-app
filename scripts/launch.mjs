#!/usr/bin/env node
/**
 * One-click start for Test Market (used by "Start Test Market.command" and npm scripts).
 *
 *   node scripts/launch.mjs --prod   production build (rebuilt only when code changed) + worker
 *   node scripts/launch.mjs --dev    dev server with hot reload + worker in watch mode
 *   add --no-open to skip opening the browser
 *
 * Steps: install packages if missing → migrations → seed → (build) → web + worker → open browser.
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { needsBuild } from './build-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

const args = new Set(process.argv.slice(2));
let mode = args.has('--dev') ? 'dev' : 'prod';
const shouldOpen = !args.has('--no-open');
const PORT = Number(process.env.PORT || 3000);
const URL_BASE = `http://localhost:${PORT}`;

// Prefer the project's portable Node (.runtime/node) for every child process.
const portableBin = path.join(root, '.runtime', 'node', 'bin');
if (existsSync(portableBin)) process.env.PATH = `${portableBin}${path.delimiter}${process.env.PATH}`;
// Keep the local app private: no anonymous usage telemetry from Next.js.
process.env.NEXT_TELEMETRY_DISABLED ??= '1';

const c = { cyan: '\x1b[36m', pink: '\x1b[35m', dim: '\x1b[2m', red: '\x1b[31m', reset: '\x1b[0m' };
const say = (msg) => console.log(`${c.cyan}[test-market]${c.reset} ${msg}`);
const fail = (msg) => console.error(`${c.red}[test-market]${c.reset} ${msg}`);

function run(cmd, cmdArgs, label) {
  say(label);
  const res = spawnSync(cmd, cmdArgs, { stdio: 'inherit', env: process.env });
  return res.status === 0;
}

async function health() {
  try {
    const res = await fetch(`${URL_BASE}/api/health`, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function portInUse() {
  try {
    await fetch(URL_BASE, { signal: AbortSignal.timeout(1500) });
    return true;
  } catch {
    return false;
  }
}

function openBrowser() {
  if (!shouldOpen) return;
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
  spawn(opener, [URL_BASE], { stdio: 'ignore', detached: true, shell: process.platform === 'win32' }).unref();
}

/** Keep demo logins convenient without shipping a shared password in source. */
function ensureLocalDemoPassword() {
  if (process.env.DEMO_PASSWORD) return;
  const envFile = '.env.local';
  const current = readFileSync(envFile, 'utf8');
  const configured = current.match(/^\s*(?:export\s+)?DEMO_PASSWORD\s*=\s*(?:"([^"]*)"|'([^']*)'|([^#\r\n]*))/m);
  const existing = configured ? (configured[1] ?? configured[2] ?? configured[3] ?? '').trim() : '';
  if (existing) {
    process.env.DEMO_PASSWORD = existing;
    return;
  }
  const secret = randomBytes(32).toString('base64url');
  const separator = current.endsWith('\n') || current.length === 0 ? '' : '\n';
  writeFileSync(envFile, `${current}${separator}DEMO_PASSWORD=${secret}\n`, { mode: 0o600 });
  chmodSync(envFile, 0o600);
  process.env.DEMO_PASSWORD = secret;
}

function prefixed(child, name, color) {
  const tag = `${color}[${name}]${c.reset} `;
  const pipe = (stream, out) => {
    let buf = '';
    stream.on('data', (chunk) => {
      buf += chunk.toString();
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) out.write(tag + line + '\n');
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
}

async function main() {
  // Already running? Just open it.
  const existing = await health();
  if (existing?.app === 'test-market') {
    say(`Test Market is already running at ${URL_BASE}. Opening it.`);
    openBrowser();
    return;
  }
  if (await portInUse()) {
    fail(`Port ${PORT} is used by another program. Close it, then start Test Market again.`);
    process.exitCode = 1;
    return;
  }

  if (!existsSync('node_modules')) {
    if (!run('npm', ['install'], 'Installing packages (first run only, about a minute)...')) {
      fail('Installing packages failed. Check the internet connection and try again.');
      process.exitCode = 1;
      return;
    }
  }
  if (!existsSync('.env.local')) {
    writeFileSync('.env.local', '# Private settings for this computer. Never committed to git, never pasted into a chat.\n# See .env.example for what each slot means.\n');
  }
  ensureLocalDemoPassword();
  // A worker left over from an earlier run can hold the SQLite file for a moment: retry briefly.
  let migrated = false;
  for (let attempt = 1; attempt <= 4 && !migrated; attempt++) {
    if (attempt > 1) {
      say(`The database is busy, trying again (${attempt}/4)...`);
      await new Promise((r) => setTimeout(r, 2500));
    }
    migrated = run('npx', ['prisma', 'migrate', 'deploy'], attempt === 1 ? 'Updating the database...' : 'Updating the database (retry)...');
  }
  if (!migrated) {
    fail('The database update failed (see above).');
    process.exitCode = 1;
    return;
  }
  if (!run('npx', ['tsx', 'prisma/seed.ts'], 'Loading demo accounts...')) {
    fail('Loading demo data failed (see above).');
    process.exitCode = 1;
    return;
  }

  if (mode === 'prod' && needsBuild(root)) {
    if (!run('npx', ['next', 'build'], 'Building the app (only after code changes, about a minute)...')) {
      fail('The production build failed, so starting in development mode instead.');
      mode = 'dev';
    }
  }

  const web =
    mode === 'prod'
      ? spawn('npx', ['next', 'start', '-p', String(PORT)], { env: { ...process.env, NODE_ENV: 'production' } })
      : spawn('npx', ['next', 'dev', '-p', String(PORT)], { env: process.env });
  const worker = spawn('npx', mode === 'prod' ? ['tsx', 'worker/index.ts'] : ['tsx', 'watch', 'worker/index.ts'], {
    env: { ...process.env, NODE_ENV: mode === 'prod' ? 'production' : 'development' },
  });
  prefixed(web, 'web', c.cyan);
  prefixed(worker, 'worker', c.pink);

  const children = [web, worker];
  let stopping = false;
  const stop = (code = 0) => {
    if (stopping) return;
    stopping = true;
    say('Stopping...');
    for (const ch of children) if (!ch.killed) ch.kill('SIGTERM');
    setTimeout(() => process.exit(code), 1500).unref();
  };
  process.on('SIGINT', () => stop(0));
  process.on('SIGTERM', () => stop(0));
  process.on('SIGHUP', () => stop(0));
  web.on('exit', (code) => {
    if (!stopping) {
      fail(`The web server stopped (code ${code}).`);
      stop(code ?? 1);
    }
  });
  worker.on('exit', (code) => {
    if (!stopping) fail(`The worker stopped (code ${code}). The app still works; scheduled jobs wait until it runs again.`);
  });

  // Wait until the app answers, then open it.
  const started = Date.now();
  while (Date.now() - started < 180_000) {
    const h = await health();
    if (h?.app === 'test-market') {
      say(`Ready at ${URL_BASE} (${mode === 'prod' ? 'production' : 'development'} mode). Keep this window open; close it to stop.`);
      openBrowser();
      return;
    }
    await new Promise((r) => setTimeout(r, 750));
  }
  fail('The app did not start within 3 minutes (see the messages above).');
}

main().catch((err) => {
  fail(err?.stack || String(err));
  process.exitCode = 1;
});
