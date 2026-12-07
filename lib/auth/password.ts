import { compare, hash } from 'bcryptjs';

/** bcrypt cost factor. 12 is a sound default for 2026 hardware. */
export const BCRYPT_COST = 12;

/** bcrypt only reads the first 72 bytes, so longer passwords are rejected up front. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72;

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return 'Use at most 72 characters.';
  return null;
}

export function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_COST);
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

/**
 * Compared against when the email is unknown, so a wrong email takes as long as a
 * wrong password (no account enumeration by timing). Computed once per process.
 */
let dummyHash: Promise<string> | null = null;
export function getDummyHash(): Promise<string> {
  dummyHash ??= hash(`dummy-${Math.random()}`, BCRYPT_COST);
  return dummyHash;
}
