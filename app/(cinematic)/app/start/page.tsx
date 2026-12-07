import type { Metadata } from 'next';
import { SectionFrame } from '@/components/shell/SectionFrame';
import { StartFlow } from '@/components/tests/StartFlow';
import { listChannels } from '@/server/tests';

export const metadata: Metadata = { title: 'Start a test' };

// The founder role check runs in the segment layout (requireRole).
export default async function StartPage() {
  const channels = await listChannels();
  return (
    <SectionFrame title="Start a test" description="Add your offer, choose places, set a sales target, then launch. About 3 minutes; you will post the listings yourself.">
      <StartFlow
        channels={channels.map((c) => ({
          key: c.key,
          name: c.name,
          kind: c.kind,
          audience: c.audience,
          accepts: c.accepts.split(','),
          feeNote: c.feeNote,
          connectNote: c.connectNote,
        }))}
      />
    </SectionFrame>
  );
}
