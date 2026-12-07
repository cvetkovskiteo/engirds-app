import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { homeFor } from '@/lib/auth/roles';
import { getPreferences } from '@/server/preferences';

/** Sends visitors to the right place: their home screen, or sign in. */
export default async function Root() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const prefs = await getPreferences(user.id);
  redirect(homeFor(user.roles, prefs.activeView));
}
