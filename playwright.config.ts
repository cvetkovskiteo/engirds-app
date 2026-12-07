import { defineConfig, devices } from '@playwright/test';
import { randomBytes } from 'node:crypto';

const PORT = 3100;

// Share one throwaway password between the isolated seed process and test process.
process.env.DEMO_PASSWORD ??= randomBytes(32).toString('base64url');

/** End-to-end tests run against an isolated production copy of the app (see scripts/e2e-server.mjs). */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: 'pipe',
  },
});
