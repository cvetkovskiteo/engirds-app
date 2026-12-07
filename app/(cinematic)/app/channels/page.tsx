import type { Metadata } from 'next';
import { founderSections } from '@/lib/routes';
import { SectionFrame } from '@/components/shell/SectionFrame';
import { ChannelsContent } from '@/components/sections/founder';

const section = founderSections[3];

export const metadata: Metadata = { title: section.title };

// The role check runs in the segment layout (requireRole).
export default function Page() {
  return (
    <SectionFrame title={section.title} description={section.description}>
      <ChannelsContent />
    </SectionFrame>
  );
}
