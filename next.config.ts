import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Images are local placeholders for now (public/placeholders, served as-is).
  // When real media arrives, allow its host here explicitly via `remotePatterns`;
  // never hot-link third-party photos.
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
