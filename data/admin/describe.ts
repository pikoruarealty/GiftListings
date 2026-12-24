/** Gives a draft that has no description one made from its own facts, for a person to edit. */
import 'server-only';
import { eq } from 'drizzle-orm';
import { overviewOf } from '@/lib/project-overview';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { getProject, updateProject } from './projects';

export async function describeDraft(projectId: string): Promise<boolean> {
  const found = await getProject(projectId);
  if (!found || found.project.overview || found.project.publishStatus === 'published') return false;
  const { project, block, configurations } = found;
  const db = getDb().db;
  const [developer] = await db
    .select({ name: t.developers.name })
    .from(t.developers)
    .where(eq(t.developers.id, project.developerId));
  const [zone] = await db.select().from(t.zones).where(eq(t.zones.id, block.zoneId));
  await updateProject(projectId, {
    overview: overviewOf(
      {
        name: project.name,
        developer: developer!.name,
        projectType: project.projectType,
        stage: project.stage,
        blockNo: block.blockNo,
        zoneNo: zone!.zoneNo,
        possessionDate: project.possessionDate,
        totalUnits: project.totalUnits,
        towers: project.facts.towers,
        floors: project.facts.floors,
        units: configurations.map((c) => ({
          unitKind: c.unitKind,
          min: c.carpetAreaSqft,
          max: c.carpetAreaMaxSqft,
          carpet: c.areaBasis === 'carpet',
        })),
      },
      new Date().toISOString().slice(0, 10),
    ),
  });
  return true;
}
