import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { homeFor } from '@/lib/auth/roles';
import { AuthScreen } from '@/components/auth/AuthScreen';

export const metadata: Metadata = { title: 'Create account' };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.roles));
  return <AuthScreen mode="signup" />;
}
