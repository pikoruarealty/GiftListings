/**
 * `bun run units:name`: names homes by their configuration, never their size. A typed bedroom
 * count names its home, the rest are named from the plans of their brochure, and what is still not
 * known is "Apartment" and listed with what the brochure did say. It lists; add `--run` to do it.
 * `--read` first has the homes of brochures read by the detailed reader (paid: OpenRouter),
 * `--limit N` of them; with `--again` also those it has read, where homes are still not named
 * (answers already paid for are kept and cost nothing).
 * Matches that need a second look are left for the project's Units tab. Nothing is published.
 * `bun run units:name "Sobha Elysia"` does only those named.
 */
import { nameHomes, nameSuggestions, unstatedHomes } from '../data/admin/names';
import { getProject, listProjects, saveConfiguration } from '../data/admin/projects';
import {
  brochuresWithoutPlans,
  latestReading,
  readHomesIntoSuggestion,
} from '../data/admin/reading';
import { getDb } from '../data/db/client';
import { asHome, HOMES } from '../lib/units/names';

const args = process.argv.slice(2);
const run = args.includes('--run');
const read = args.includes('--read');
const again = args.includes('--again');
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;
const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--limit');
const wanted = (name: string) => !only.length || only.includes(name);

if (read) {
  const targets = (await brochuresWithoutPlans(again))
    .filter((t) => wanted(t.name))
    .slice(0, limit);
  console.log(`${targets.length} brochure(s) to read for homes.`);
  for (const target of targets) console.log('  ', target.name);
  if (targets.length) {
    const [low, high] = [targets.length * 0.3, targets.length * 1];
    console.log(`About US$${low.toFixed(2)} to US$${high.toFixed(2)}, at most US$2 each.`);
  }
  if (run) {
    let spent = 0;
    for (const [i, target] of targets.entries()) {
      const at = `${i + 1}/${targets.length} ${target.name}`;
      try {
        const reading = await readHomesIntoSuggestion(target.projectId, target.mediaId);
        spent += reading.cost;
        console.log(
          `${at}: ${reading.units.length} home type(s) read, US$${reading.cost.toFixed(2)}.`,
        );
        for (const doubt of reading.doubts) console.log('     check:', doubt);
      } catch (cause) {
        console.log(`${at}: not read - ${cause instanceof Error ? cause.message : cause}`);
      }
    }
    console.log(`Spent US$${spent.toFixed(2)}.\n`);
  }
}

const projects = (await listProjects()).filter((p) => wanted(p.name));
const toPublish = new Set<string>();
const link = (id: string) => `/admin/projects/${id}?tab=units`;

// First the homes whose name does not follow what is already known about them.
let tidied = 0;
for (const project of projects) {
  const found = await getProject(project.id);
  for (const held of found?.configurations ?? []) {
    const next = asHome(held);
    if (next.label === held.label && next.bedrooms === held.bedrooms) continue;
    tidied++;
    if (project.status === 'published') toPublish.add(project.name);
    if (!run) continue;
    // The row's own numbers are the database's: writing `seq` back is refused.
    const { id, seq, projectId: owner, ...values } = held;
    void seq;
    void owner;
    await saveConfiguration(project.id, id, values);
  }
}
console.log(`${tidied} home type(s) ${run ? 'renamed' : 'to rename'} from what is already stored.`);

let named = 0;
const toCheck: string[] = [];
for (const project of projects) {
  const suggestions = await nameSuggestions(project.id);
  if (!suggestions.length) continue;
  const listed = (of: typeof suggestions) =>
    of.map((s) => `${s.carpetSqft} sq ft: ${s.name}${s.was ? ` (was ${s.was})` : ''}`).join(', ');
  const sure = suggestions.filter((s) => !s.doubtful);
  const doubtful = suggestions.length - sure.length;
  console.log(project.name, '-', listed(sure) || 'none certain');
  if (doubtful) toCheck.push(`${project.name} (${doubtful}): ${link(project.id)}`);
  if (run && sure.length) {
    named += await nameHomes(project.id);
    if (project.status === 'published') toPublish.add(project.name);
  }
}
console.log(
  run ? `\n${named} named from brochures.` : '\nNothing has been changed. Add --run to do it.',
);
if (toCheck.length) console.log(`To check by hand:\n  ${toCheck.join('\n  ')}`);

// What is left, and what the brochure did say, so the reason shows.
console.log('\nHomes still with no configuration:');
for (const project of projects) {
  const left = await unstatedHomes(project.id);
  if (!left.length) continue;
  console.log(`  ${project.name} (${left.length}): ${link(project.id)}`);
  console.log(`    sizes: ${left.map((h) => h.carpetSqft).join(', ')} sq ft carpet`);
  const reading = await latestReading(project.id);
  const plans = (reading?.units ?? []).filter((u) => HOMES.includes(u.unitKind));
  console.log(
    !reading
      ? '    no brochure reading'
      : !plans.length
        ? '    the brochure reading holds no home sizes'
        : `    brochure: ${plans
            .map(
              (u) =>
                `${u.label} = ${u.areaSqft}${u.areaMaxSqft ? ` to ${u.areaMaxSqft}` : ''}${u.balconySqft ? ` + ${u.balconySqft}` : ''} ${u.areaBasis === 'carpet' ? 'carpet' : 'area'}${u.reraSqft ? `, RERA ${u.reraSqft}` : ''}${u.bedrooms ? `, ${u.bedrooms} bed` : ', no bedrooms'}${u.flats?.length ? `, flats ${u.flats.join(' ')}` : ''}`,
            )
            .join('; ')}`,
  );
}
if (toPublish.size) console.log(`\nPress "Publish changes" for: ${[...toPublish].join(', ')}`);
await getDb().sql.end();
