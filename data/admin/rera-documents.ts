/** Where a registration's filed brochure and plans are on GujRERA. Server only, after the admin check. */
import 'server-only';
import { eq } from 'drizzle-orm';
import { documentUrl } from '@/lib/rera/documents';
import { createGujreraAdapter } from '@/lib/rera/gujrera';
import { gujreraCall } from '@/lib/rera/unit-list';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { idFromPageUrl } from '../inventory/check';

export async function reraDocumentUrl(reraId: string, kind: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(reraId)) return null;
  const [row] = await getDb()
    .db.select()
    .from(t.reraRegistrations)
    .where(eq(t.reraRegistrations.id, reraId));
  if (!row) return null;
  const id =
    idFromPageUrl(row.sourceUrl) ?? (await createGujreraAdapter().projectIdOf!(row.registrationNo));
  return documentUrl(await gujreraCall(`/project_reg/public/getproject-doc/${id}`), kind);
}
