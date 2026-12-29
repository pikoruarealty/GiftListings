/** What a project page shows of its updates: only what a person has published. Server only. */
import 'server-only';
import { updatesOf } from '../db/updates';
import type { ProjectUpdate } from '../types';

export async function readProjectUpdates(projectId: string): Promise<ProjectUpdate[]> {
  if (!process.env.DATABASE_URL) return [];
  return (await updatesOf(projectId, 'published')).map(
    ({ id, data, photos, asOf, publishedAt }) => ({
      id,
      projectId,
      data,
      photos,
      asOf,
      publishedAt,
    }),
  );
}
