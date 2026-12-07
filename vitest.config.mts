import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: { alias: { '@': root } },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // Tests that touch the database use their own SQLite file, migrated before the run.
    env: { DATABASE_URL: 'file:./test.db' },
    globalSetup: ['tests/unit/globalSetup.ts'],
    fileParallelism: false,
  },
});
