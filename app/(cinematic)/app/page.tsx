import type { Metadata } from 'next';
import { founderSections } from '@/lib/routes';
import { SectionFrame } from '@/components/shell/SectionFrame';
import { CommandCenterContent } from '@/components/sections/founder';

const section = founderSections[0];

export const metadata: Metadata = { title: section.title };

// The role check runs in the segment layout (requireRole).
export default function Page() {
  return (
    <SectionFrame title={section.title} description={section.description}>
      <CommandCenterContent />
    </SectionFrame>
  );
}
