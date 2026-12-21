import { SITE } from '@/lib/config/site';

/** Absolute URL on this site for a path that starts with "/". Origin comes from NEXT_PUBLIC_SITE_URL. */
export function absoluteUrl(path: string): string {
  const origin = SITE.url.replace(/\/+$/, '');
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}
