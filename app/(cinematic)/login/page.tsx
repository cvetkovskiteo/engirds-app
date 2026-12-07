import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { homeFor, safeNextPath } from '@/lib/auth/roles';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { DEMO_PASSWORD, demoProfiles, showDemoLogins } from '@/lib/demoAccounts';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.roles));
  const { next } = await searchParams;
  const demo = showDemoLogins();
  return (
    <AuthScreen
      mode="login"
      next={safeNextPath(next)}
      demoProfiles={demo ? demoProfiles : []}
      demoPassword={demo ? DEMO_PASSWORD : undefined}
    />
  );
}
