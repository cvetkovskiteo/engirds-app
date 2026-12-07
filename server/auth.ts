import { db } from '@/lib/db';
import { getDummyHash, hashPassword, verifyPassword } from '@/lib/auth/password';
import { hashToken, newSessionToken, sessionExpiry } from '@/lib/auth/tokens';
import type { AppRole } from '@/lib/auth/roles';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  roles: AppRole[];
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function findUserByEmail(email: string) {
  return db.user.findUnique({ where: { email: normalizeEmail(email) }, include: { roles: true } });
}

export class EmailTakenError extends Error {
  constructor() {
    super('An account with this email already exists.');
  }
}

export async function createUser(input: {
  email: string;
  name: string;
  password: string;
  roles: AppRole[];
}): Promise<SessionUser> {
  const email = normalizeEmail(input.email);
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) throw new EmailTakenError();
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await db.user.create({
      data: {
        email,
        name: input.name.trim(),
        passwordHash,
        roles: { create: input.roles.map((role) => ({ role })) },
        preference: { create: {} },
      },
      include: { roles: true },
    });
    return toSessionUser(user);
  } catch (err) {
    if (typeof err === 'object' && err && 'code' in err && err.code === 'P2002') throw new EmailTakenError();
    throw err;
  }
}

/** Returns the user if the email and password match, otherwise null. */
export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const user = await findUserByEmail(email);
  if (!user) {
    await verifyPassword(password, await getDummyHash());
    return null;
  }
  const ok = await verifyPassword(password, user.passwordHash);
  return ok ? toSessionUser(user) : null;
}

export async function createSession(userId: string, userAgent?: string | null) {
  const token = newSessionToken();
  const expiresAt = sessionExpiry();
  await db.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt, userAgent: userAgent?.slice(0, 300) ?? null },
  });
  return { token, expiresAt };
}

/** Looks up a live session by its cookie token. Expired sessions are removed. */
export async function getSessionUser(token: string): Promise<SessionUser | null> {
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { roles: true } } },
  });
  if (!session) return null;
  const now = new Date();
  if (session.expiresAt <= now) {
    await db.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  // Touch lastSeenAt at most every 10 minutes to keep writes rare.
  if (now.getTime() - session.lastSeenAt.getTime() > 10 * 60 * 1000) {
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: now } }).catch(() => undefined);
  }
  return toSessionUser(session.user);
}

export async function deleteSession(token: string) {
  await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

function toSessionUser(user: { id: string; email: string; name: string; roles: { role: AppRole }[] }): SessionUser {
  const order: AppRole[] = ['FOUNDER', 'PARTNER', 'ADMIN'];
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: order.filter((r) => user.roles.some((ur) => ur.role === r)),
  };
}
