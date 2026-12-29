import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MEDIA_DIR } from '@/lib/uploads';

/** Pictures uploaded in the admin. Each has a random name and never changes. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const type = /^[\w-]+\.(webp|jpg)$/.exec(name)?.[1];
  const body = type ? await readFile(join(MEDIA_DIR, name)).catch(() => null) : null;
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      'Content-Type': type === 'jpg' ? 'image/jpeg' : 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
