import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { color } from '@/lib/tokens';
import '@/styles/tokens.css';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['200', '300', '400', '600'],
  variable: '--font-inter',
  display: 'swap',
});

// Tab icon drawn as inline SVG (no image files): a cyan ring around a navy disc.
const icon = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="${color.navy900}"/><circle cx="16" cy="16" r="10" fill="none" stroke="${color.cyan400}" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="${color.cyan200}"/></svg>`,
)}`;

export const metadata: Metadata = {
  title: { default: 'Test Market', template: '%s | Test Market' },
  description: 'Check your strategy against the market with small sales experiments. Likes are not evidence. Payments are.',
  icons: { icon },
};

export const viewport: Viewport = {
  themeColor: color.navy900,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
