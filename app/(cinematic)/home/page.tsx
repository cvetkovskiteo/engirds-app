import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth/session';
import { founderSections } from '@/lib/routes';
import { HomeRow } from '@/components/home/HomeRow';

export const metadata: Metadata = { title: 'Home' };

export default async function Page() {
  await requireRole('FOUNDER');
  return <HomeRow homePath="/home" sections={founderSections} />;
}
