'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticate, createSession, createUser, deleteSession, EmailTakenError } from '@/server/auth';
import { getPreferences, updatePreferences, type Preferences } from '@/server/preferences';
import { enqueue } from '@/server/jobs/queue';
import { clearSessionCookie, getCurrentUser, readSessionToken, requireRole, setSessionCookie } from '@/lib/auth/session';
import { homeFor, safeNextPath } from '@/lib/auth/roles';
import { passwordProblem } from '@/lib/auth/password';
import { loginLimiter, signupLimiter } from '@/lib/auth/rateLimit';

export type AuthState = {
  error?: string;
  fieldErrors?: Partial<Record<'name' | 'email' | 'password', string>>;
  values?: { name?: string; email?: string };
};

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.').max(200);

async function clientKey(email: string) {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  return `${ip}:${email}`;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const rawEmail = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');
  const next = safeNextPath(String(formData.get('next') ?? ''));
  const email = emailSchema.safeParse(rawEmail);
  if (!email.success) return { fieldErrors: { email: 'Enter a valid email address.' }, values: { email: rawEmail } };
  if (!password) return { fieldErrors: { password: 'Enter your password.' }, values: { email: rawEmail } };

  if (!loginLimiter.hit(await clientKey(email.data))) {
    return { error: 'Too many attempts. Wait 10 minutes, then try again.', values: { email: rawEmail } };
  }
  const user = await authenticate(email.data, password);
  if (!user) return { error: 'That email and password don’t match an account.', values: { email: rawEmail } };

  loginLimiter.reset(await clientKey(email.data));
  const ua = (await headers()).get('user-agent');
  const { token, expiresAt } = await createSession(user.id, ua);
  await setSessionCookie(token, expiresAt);
  const prefs = await getPreferences(user.id);
  revalidatePath('/', 'layout');
  redirect(next ?? homeFor(user.roles, prefs.activeView));
}

export async function signupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get('name') ?? '').trim();
  const rawEmail = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');
  const values = { name, email: rawEmail };
  const fieldErrors: AuthState['fieldErrors'] = {};
  if (name.length < 1 || name.length > 80) fieldErrors.name = 'Enter your name (up to 80 characters).';
  const email = emailSchema.safeParse(rawEmail);
  if (!email.success) fieldErrors.email = 'Enter a valid email address.';
  const pwProblem = passwordProblem(password);
  if (pwProblem) fieldErrors.password = pwProblem;
  if (Object.keys(fieldErrors).length || !email.success) return { fieldErrors, values };

  if (!signupLimiter.hit(await clientKey('signup'))) {
    return { error: 'Too many new accounts from here. Wait 10 minutes, then try again.', values };
  }
  let userId: string;
  try {
    const user = await createUser({ email: email.data, name, password, roles: ['FOUNDER'] });
    userId = user.id;
  } catch (err) {
    if (err instanceof EmailTakenError) return { fieldErrors: { email: 'This email already has an account. Sign in instead.' }, values };
    throw err;
  }
  const ua = (await headers()).get('user-agent');
  const { token, expiresAt } = await createSession(userId, ua);
  await setSessionCookie(token, expiresAt);
  revalidatePath('/', 'layout');
  redirect('/home');
}

export async function logoutAction() {
  const token = await readSessionToken();
  if (token) await deleteSession(token);
  await clearSessionCookie();
  revalidatePath('/', 'layout');
  redirect('/login');
}

/** Saves interface settings for the signed-in user. Ignored when signed out (localStorage still keeps them). */
export async function savePreferencesAction(patch: Partial<Preferences>): Promise<Preferences | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const safe: Partial<Preferences> = { ...patch };
  if (safe.activeView && !user.roles.includes(safe.activeView)) delete safe.activeView;
  return updatePreferences(user.id, safe);
}

/** Switches between the founder and partner view for accounts that hold both roles. */
export async function switchViewAction(view: 'FOUNDER' | 'PARTNER') {
  const user = await getCurrentUser();
  if (!user || !user.roles.includes(view)) return;
  await updatePreferences(user.id, { activeView: view });
  redirect(view === 'FOUNDER' ? '/home' : '/partner');
}

/** Admin: queue a test job to check that the worker is running. */
export async function queuePingAction() {
  await requireRole('ADMIN');
  await enqueue('system.ping', { note: 'Queued from the admin page' });
  revalidatePath('/admin');
}
