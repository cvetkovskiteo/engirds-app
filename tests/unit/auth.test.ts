import { describe, expect, it } from 'vitest';
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/auth/password';
import { hashToken, newSessionToken, sessionExpiry, SESSION_TTL_DAYS } from '@/lib/auth/tokens';
import { homeFor, roleForPath, safeNextPath } from '@/lib/auth/roles';
import { createLimiter } from '@/lib/auth/rateLimit';

describe('passwords', () => {
  it('hashes with bcrypt and verifies', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  }, 20_000);

  it('rejects short and over-long passwords', () => {
    expect(passwordProblem('short')).toMatch(/at least 8/);
    expect(passwordProblem('x'.repeat(73))).toMatch(/at most 72/);
    expect(passwordProblem('long enough')).toBeNull();
  });
});

describe('session tokens', () => {
  it('are random and stored only as a SHA-256 hash', () => {
    const a = newSessionToken();
    const b = newSessionToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(a)).not.toContain(a);
  });

  it(`expire after ${SESSION_TTL_DAYS} days`, () => {
    const now = new Date('2026-01-01T00:00:00Z');
    expect(sessionExpiry(now).toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });
});

describe('roles and redirects', () => {
  it('sends each role to its own home', () => {
    expect(homeFor(['FOUNDER'])).toBe('/home');
    expect(homeFor(['PARTNER'])).toBe('/partner');
    expect(homeFor(['ADMIN'])).toBe('/admin');
    expect(homeFor(['FOUNDER', 'PARTNER'], 'PARTNER')).toBe('/partner');
    expect(homeFor(['PARTNER'], 'FOUNDER')).toBe('/partner');
  });

  it('maps protected paths to roles', () => {
    expect(roleForPath('/app/offers')).toBe('FOUNDER');
    expect(roleForPath('/home')).toBe('FOUNDER');
    expect(roleForPath('/partner/requests')).toBe('PARTNER');
    expect(roleForPath('/admin')).toBe('ADMIN');
    expect(roleForPath('/apple')).toBeNull();
    expect(roleForPath('/style-guide')).toBeNull();
  });

  it('only allows same-site next paths', () => {
    expect(safeNextPath('/app/reports')).toBe('/app/reports');
    expect(safeNextPath('https://evil.example')).toBeNull();
    expect(safeNextPath('//evil.example')).toBeNull();
    expect(safeNextPath('/\\evil.example')).toBeNull();
    expect(safeNextPath('/login')).toBeNull();
  });
});

describe('rate limiter', () => {
  it('blocks after the limit and resets after the window', () => {
    const limiter = createLimiter(2, 1000);
    expect(limiter.hit('k', 0)).toBe(true);
    expect(limiter.hit('k', 10)).toBe(true);
    expect(limiter.hit('k', 20)).toBe(false);
    expect(limiter.hit('k', 1001)).toBe(true);
  });
});
