import { requireRole } from '@/lib/auth/session';

/** Founder sections. Signed-out → /login; other roles → their own home. */
export default async function FounderLayout({ children }: { children: React.ReactNode }) {
  await requireRole('FOUNDER');
  return children;
}
