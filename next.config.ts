import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

/*
 * What the pages may load: their own files and OpenStreetMap's map pictures. Scripts and styles
 * written into the page are allowed because Next.js writes them; nothing from elsewhere runs.
 * Development needs more (hot reload), so the policy is sent by the built site only.
 */
const CONTENT_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // OpenStreetMap's tile policy needs the site's address sent; no path goes to other sites.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), payment=()' },
  // Browsers ignore this over plain HTTP, so it only takes effect on the live HTTPS site.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ...(process.env.NODE_ENV === 'production'
    ? [{ key: 'Content-Security-Policy', value: CONTENT_POLICY }]
    : []),
];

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
  // Gated files set their own, stricter policy (app/files).
  async headers() {
    return [{ source: '/((?!files/).*)', headers: SECURITY_HEADERS }];
  },
};

export default createNextIntlPlugin('./i18n/request.ts')(nextConfig);
