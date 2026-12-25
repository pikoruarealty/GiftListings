import { logAccess, personData } from '@/data/admin/privacy';
import { currentAdmin } from '@/data/auth/session';

/** One person's data as a file, to send to them. For a signed-in admin only, and recorded. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const missing = () => new Response('Not found', { status: 404 });
  const admin = await currentAdmin();
  if (!admin?.twoFactorEnabled) return missing();
  const { id } = await ctx.params;
  const data = /^[0-9a-f-]{36}$/i.test(id) ? await personData(id) : null;
  if (!data) return missing();
  await logAccess(admin.email, 'exported personal data', id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="personal-data.json"',
      'Cache-Control': 'private, no-store',
    },
  });
}
