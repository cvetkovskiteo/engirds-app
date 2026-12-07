import type { Metadata } from 'next';

/** Keep the old URL working, but point it at the real launch flow. */
export { default } from '../start/page';

export const metadata: Metadata = { title: 'Start a test' };
