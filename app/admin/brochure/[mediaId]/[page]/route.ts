import sharp from 'sharp';
import { getBrochure } from '@/data/admin/brochure';
import { currentAdmin } from '@/data/auth/session';
import { renderPage } from '@/lib/pdf';

/** One brochure page as a picture, small or (`?large=1`) to read, for a signed-in admin only. */
export async function GET(
  request: Request,
  ctx: { params: Promise<{ mediaId: string; page: string }> },
) {
  const admin = await currentAdmin();
  if (!admin?.twoFactorEnabled) return new Response('Not found', { status: 404 });
  const { mediaId, page } = await ctx.params;
  const found = await getBrochure(mediaId);
  const large = new URL(request.url).searchParams.has('large');
  const png =
    found && (await renderPage(found.bytes, Number(page), large ? 1600 : 360).catch(() => null));
  if (!png) return new Response('Not found', { status: 404 });
  // A large page as PNG runs to megabytes.
  const picture = large ? await sharp(png).webp({ quality: 85 }).toBuffer() : png;
  return new Response(new Uint8Array(picture), {
    headers: {
      'Content-Type': large ? 'image/webp' : 'image/png',
      'Cache-Control': 'private, max-age=600',
    },
  });
}
