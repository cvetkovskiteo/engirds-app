import { requireRole } from '@/lib/auth/session';

/** Partner portal. Signed-out → /login; other roles → their own home. */
export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  await requireRole('PARTNER');
  return children;
}
