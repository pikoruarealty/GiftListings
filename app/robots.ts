import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo/site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/kit', '/saved', '/my-space', '/files/', '/admin'] }],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
