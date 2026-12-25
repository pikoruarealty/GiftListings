/** Work on a stored brochure: drop pages from the download, or keep pages as pictures. */
import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { and, eq } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { PRIVATE_DIR } from '@/lib/files';
import { dropPages, renderPage } from '@/lib/pdf';
import { savePicture, savePrivatePdf } from '@/lib/uploads';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { addMedia, getProject, removeUnused } from './projects';

export async function getBrochure(mediaId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(mediaId)) return null;
  const [media] = await getDb().db.select().from(t.media).where(eq(t.media.id, mediaId));
  const name = media && /^\/private\/([\w-]+\.pdf)$/.exec(media.url ?? '')?.[1];
  if (!media || !name) return null;
  const bytes = await readFile(join(PRIVATE_DIR, name)).catch(() => null);
  return bytes ? { media, bytes } : null;
}

async function mine(projectId: string, mediaId: string) {
  const found = await getBrochure(mediaId);
  if (!found || found.media.projectId !== projectId) throw new InputError('No such brochure.');
  return found;
}

/** Replaces the downloadable file with one without these pages. */
export async function removeBrochurePages(projectId: string, mediaId: string, pages: number[]) {
  const { media, bytes } = await mine(projectId, mediaId);
  const project = await getProject(projectId);
  const saved = await savePrivatePdf(
    await dropPages(bytes, pages),
    `${project!.project.slug}-${media.kind.replace('_', '-')}`,
  );
  await getDb()
    .db.update(t.media)
    .set({ url: saved.url })
    .where(and(eq(t.media.id, mediaId), eq(t.media.projectId, projectId)));
  // The version on the site may still offer the old file.
  await removeUnused(projectId, [media.url]);
}

export async function picturesFromPages(
  projectId: string,
  mediaId: string,
  pages: number[],
  kind: 'photo' | 'floor_plan' | 'master_plan',
  artistImpression: boolean,
) {
  const { bytes } = await mine(projectId, mediaId);
  const project = (await getProject(projectId))!.project;
  if (!pages.length) throw new InputError('Tick the pages to use.');
  if (pages.length > 12) throw new InputError('At most 12 pages at a time.');
  const what = { photo: 'Photo', floor_plan: 'Floor plan', master_plan: 'Site plan' }[kind];
  for (const page of pages) {
    const saved = await savePicture(
      await renderPage(bytes, page, 2000),
      `${project.slug}-${kind.replace('_', '-')}`,
    );
    const title = `${what}, page ${page}`;
    await addMedia({
      projectId,
      kind,
      title,
      altText: `${title}: ${project.name}`,
      accessTier: 'open',
      isArtistImpression: artistImpression,
      sort: 100 + page,
      ...saved,
    });
  }
}
