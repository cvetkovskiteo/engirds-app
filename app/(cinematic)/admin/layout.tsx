import { requireRole } from '@/lib/auth/session';

/** Admin area. Signed-out → /login; other roles → their own home. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole('ADMIN');
  return children;
}
