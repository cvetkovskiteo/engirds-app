import { cookies } from 'next/headers';
import { getCurrentUser } from '@/lib/auth/session';
import { INTRO_COOKIE } from '@/lib/intro';
import { getPreferences } from '@/server/preferences';
import { CinematicShell } from '@/components/shell/CinematicShell';

/**
 * Cinematic skin: the world, HUD, sound and transitions are mounted once here and
 * persist across every page inside this group (auth pages, home rows, sections).
 */
export default async function CinematicLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const prefs = user ? await getPreferences(user.id) : null;
  const introPlay = !(await cookies()).has(INTRO_COOKIE);
  return (
    <CinematicShell user={user} prefs={prefs} introPlay={introPlay}>
      {children}
    </CinematicShell>
  );
}
