import { createHash, randomBytes } from 'node:crypto';

export const SESSION_COOKIE = 'tm_session';
export const SESSION_TTL_DAYS = 30;

/** 32 random bytes, URL-safe. Only the cookie ever holds this value. */
export function newSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

/** The database stores only the SHA-256 of the token, so a leaked DB can't be replayed. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function sessionExpiry(from = new Date()): Date {
  return new Date(from.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
}
