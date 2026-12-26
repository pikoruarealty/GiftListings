import { isGoodPageLink } from '@/lib/files';
import { pageImage } from '@/lib/page-images';
import { sessionSecret } from '@/lib/session';

/** One page of a gated file as a picture, for whoever holds a link signed a short while ago. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ name: string; page: string }> },
) {
  const { name, page } = await params;
  const query = new URL(request.url).searchParams;
  const missing = () => new Response('Not found', { status: 404 });
  const number = Number(page);
  if (!isGoodPageLink(name, number, query.get('e'), query.get('s'), sessionSecret())) {
    return missing();
  }
  const picture = await pageImage(name, number);
  if (!picture) return missing();
  return new Response(new Uint8Array(picture), {
    headers: {
      'Content-Type': 'image/webp',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
  });
}
