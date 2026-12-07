import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The Next.js badge would sit on top of the HUD mini-map (bottom-left).
  devIndicators: false,
  // End-to-end tests build into their own folder so they never touch the app's build.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
