import type { Metadata } from 'next';
import { StyleGuide } from '@/components/styleguide/StyleGuide';

export const metadata: Metadata = { title: 'Style guide' };

// Public on purpose: no data, works from the login screen too (G key).
export default function Page() {
  return <StyleGuide />;
}
