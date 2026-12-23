import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { isGoodFileLink, PRIVATE_DIR } from '@/lib/files';
import { sessionSecret } from '@/lib/session';

const TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

/** A gated file, for whoever holds a link signed in the last few minutes. */
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const query = new URL(request.url).searchParams;
  const missing = () => new Response('Not found', { status: 404 });
  if (!isGoodFileLink(name, query.get('e'), query.get('s'), sessionSecret())) return missing();

  const body = await readFile(join(PRIVATE_DIR, name)).catch(() => null);
  if (!body) return missing();
  return new Response(new Uint8Array(body), {
    headers: {
      'Content-Type': TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream',
      'Content-Disposition': `inline; filename="${name}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
      // An SVG opened directly must not run anything.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
