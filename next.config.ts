import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // No generated AGENTS.md: the project keeps its own rules in CLAUDE.md.
  agentRules: false,
  // Set NEXT_DIST_DIR to verify a production build without overwriting a running `next dev`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Images are local placeholders for now (public/placeholders, served as-is).
  // When real media arrives, allow its host here explicitly via `remotePatterns`;
  // never hot-link third-party photos.
  // Native or file-reading packages the build must not bundle.
  serverExternalPackages: ['sharp', '@napi-rs/canvas', 'pdfjs-dist'],
  // Admin uploads (brochures, photos) go through server actions, whose default limit is 1 MB.
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '26mb' } },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
