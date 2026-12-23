import { getBrochure } from '@/data/admin/brochure';
import { currentAdmin } from '@/data/auth/session';
import { renderPage } from '@/lib/pdf';

/** A small picture of one brochure page, for a signed-in admin only. */
export async function GET(_: Request, ctx: { params: Promise<{ mediaId: string; page: string }> }) {
  const admin = await currentAdmin();
  if (!admin?.twoFactorEnabled) return new Response('Not found', { status: 404 });
  const { mediaId, page } = await ctx.params;
  const found = await getBrochure(mediaId);
  const png = found && (await renderPage(found.bytes, Number(page), 360).catch(() => null));
  if (!png) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=600' },
  });
}
