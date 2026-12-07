import type { Metadata } from 'next';
import { partnerSections } from '@/lib/routes';
import { SectionFrame } from '@/components/shell/SectionFrame';
import { PublishedContent } from '@/components/sections/partner';

const section = partnerSections[1];

export const metadata: Metadata = { title: section.title };

// The role check runs in the segment layout (requireRole).
export default function Page() {
  return (
    <SectionFrame title={section.title} description={section.description}>
      <PublishedContent />
    </SectionFrame>
  );
}
