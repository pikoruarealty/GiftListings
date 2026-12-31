/**
 * `bun run sources:correct`: takes "unit sizes" off a brochure's credit where no size on the
 * listing is one the brochure's readings give. It lists what it would change; add `--run`. A
 * published project shows the correction once its changes are published.
 */
import { eq } from 'drizzle-orm';
import { getDb } from '../data/db/client';
import { recordedSizesFrom, withoutSizes } from '../lib/rules/sources';
import * as t from '../data/db/schema';

const run = process.argv.includes('--run');
const { db, sql } = getDb();

const [projects, types, floors, records] = await Promise.all([
  db.select().from(t.projects),
  db.select().from(t.configurations),
  db.select().from(t.floorGroups),
  db.select().from(t.sourceRecords).where(eq(t.sourceRecords.source, 'brochure')),
]);

type Read = {
  units?: { areaSqft?: number; areaMaxSqft?: number; superBuiltUpSqft?: number }[];
  floors?: { floorSqft?: number }[];
};

const changed: string[] = [];
const toPublish: string[] = [];
for (const project of projects) {
  const sources = project.sources ?? [];
  if (!sources.some((s) => s.kind === 'brochure' && s.covers.includes('sizes'))) continue;
  const read = records.filter((r) => r.projectId === project.id).map((r) => r.data as Read);
  // With nothing read there is nothing to compare: a person may have typed the source in.
  if (!read.length) continue;
  const given = read.flatMap((r) => [
    ...(r.units ?? []).flatMap((u) => [u.areaSqft, u.areaMaxSqft, u.superBuiltUpSqft]),
    ...(r.floors ?? []).map((f) => f.floorSqft),
  ]);
  const listed = [
    ...types
      .filter((c) => c.projectId === project.id)
      .flatMap((c) => [c.carpetAreaSqft, c.carpetAreaMaxSqft, c.superBuiltUpAreaSqft]),
    ...floors.filter((f) => f.projectId === project.id).map((f) => f.floorSqft),
  ];
  if (recordedSizesFrom(listed, given)) continue;
  changed.push(project.name);
  if (!run) continue;
  await db
    .update(t.projects)
    .set({ sources: withoutSizes(sources, 'brochure'), updatedAt: new Date() })
    .where(eq(t.projects.id, project.id));
  if (project.publishStatus === 'published') toPublish.push(project.name);
}

console.log(
  changed.length
    ? `${run ? 'Corrected' : 'Would correct'} ${changed.length}:\n  ${changed.join('\n  ')}`
    : 'Nothing to correct.',
);
if (changed.length && !run) console.log('Nothing has been changed. Add --run to do it.');
if (toPublish.length) console.log(`Press "Publish changes" for: ${toPublish.join(', ')}`);
await sql.end();
