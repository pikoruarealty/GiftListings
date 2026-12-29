import { reraDocumentUrl } from '@/data/admin/rera-documents';
import { currentAdmin } from '@/data/auth/session';

/** Sends a signed-in admin to a file the developer filed with GujRERA. Nothing is copied here. */
export async function GET(_: Request, ctx: { params: Promise<{ reraId: string; kind: string }> }) {
  const missing = (text = 'Not found') => new Response(text, { status: 404 });
  const admin = await currentAdmin();
  if (!admin?.twoFactorEnabled) return missing();
  const { reraId, kind } = await ctx.params;
  const url = await reraDocumentUrl(reraId, kind).catch(() => null);
  return url ? Response.redirect(url, 302) : missing('GujRERA did not give that file.');
}
