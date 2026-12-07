// Loads .env and .env.local exactly like Next.js does. Imported first by the worker and the seed.
import { loadEnvConfig } from '@next/env';

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production', { info: () => {}, error: console.error });
