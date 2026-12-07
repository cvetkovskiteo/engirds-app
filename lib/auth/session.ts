import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE } from '@/lib/auth/tokens';
import { homeFor, type AppRole } from '@/lib/auth/roles';
import { getSessionUser, type SessionUser } from '@/server/auth';

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getSessionUser(token);
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

/** Use in protected layouts, pages and server actions. Wrong role → the user's own home. */
export async function requireRole(role: AppRole): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.roles.includes(role)) redirect(homeFor(user.roles));
  return user;
}

function secureCookies(): boolean {
  return (process.env.APP_URL ?? '').startsWith('https://');
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies(),
    path: '/',
    expires: expiresAt,
  });
}

export async function readSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
