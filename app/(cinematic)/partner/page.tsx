import type { Metadata } from 'next';
import { partnerSections } from '@/lib/routes';
import { HomeRow } from '@/components/home/HomeRow';

export const metadata: Metadata = { title: 'Partner portal' };

// The partner layout already checks the PARTNER role.
export default function Page() {
  return <HomeRow homePath="/partner" sections={partnerSections} />;
}
