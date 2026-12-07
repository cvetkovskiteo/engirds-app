import { PrismaClient } from '@prisma/client';

/**
 * One Prisma client per process. In dev, Next.js hot reload re-evaluates modules,
 * so the client is cached on globalThis to avoid opening a new connection each time.
 * Used by the web app, the worker and the seed (so no Next.js-only imports here).
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
