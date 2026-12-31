/**
 * `bun run units:name`: names homes known only by size ("1156 sq ft home") from the plans of their
 * brochure. It lists what it can name; add `--run` to do it. `--read` also has brochures that were
 * not yet read for balcony sizes and bedrooms read first (paid: OpenRouter), `--limit N` of them.
 * Matches that need a second look are left for the project's Units tab. Nothing is published.
 * `bun run units:name "Sobha Elysia"` does only those named.
 */
import { nameHomes, nameSuggestions } from '../data/admin/names';
import { listProjects } from '../data/admin/projects';
import { brochuresWithoutPlans, readIntoSuggestion } from '../data/admin/reading';
import { getDb } from '../data/db/client';

const args = process.argv.slice(2);
const run = args.includes('--run');
const read = args.includes('--read');
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;
const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--limit');
const wanted = (name: string) => !only.length || only.includes(name);

if (read) {
  const targets = (await brochuresWithoutPlans()).filter((t) => wanted(t.name)).slice(0, limit);
  console.log(`${targets.length} brochure(s) to read for balcony sizes and bedrooms.`);
  for (const target of targets) console.log('  ', target.name);
  if (targets.length) {
    const [low, high] = [targets.length * 0.1, targets.length * 0.3];
    console.log(`About US$${low.toFixed(2)} to US$${high.toFixed(2)}.`);
  }
  if (run) {
    let spent = 0;
    for (const [i, target] of targets.entries()) {
      const at = `${i + 1}/${targets.length} ${target.name}`;
      try {
        const reading = await readIntoSuggestion(target.projectId, target.mediaId);
        spent += reading.cost ?? 0;
        console.log(`${at}: ${reading.units.length} unit(s) read.`);
      } catch (cause) {
        console.log(`${at}: not read - ${cause instanceof Error ? cause.message : cause}`);
      }
    }
    console.log(`Spent US$${spent.toFixed(2)}.\n`);
  }
}

let named = 0;
const toCheck: string[] = [];
const toPublish: string[] = [];
for (const project of await listProjects()) {
  if (!wanted(project.name)) continue;
  const suggestions = await nameSuggestions(project.id);
  if (!suggestions.length) continue;
  const sure = suggestions.filter((s) => !s.doubtful);
  const doubtful = suggestions.length - sure.length;
  const list = sure.map((s) => `${s.carpetSqft} sq ft: ${s.name}`).join(', ');
  console.log(project.name, '-', list || 'none certain');
  if (doubtful) {
    toCheck.push(`${project.name} (${doubtful}): /admin/projects/${project.id}?tab=units`);
  }
  if (run && sure.length) {
    named += await nameHomes(project.id);
    if (project.status === 'published') toPublish.push(project.name);
  }
}

console.log(
  run ? `\n${named} home type(s) named.` : '\nNothing has been changed. Add --run to do it.',
);
if (toCheck.length) console.log(`To check by hand:\n  ${toCheck.join('\n  ')}`);
if (toPublish.length) console.log(`Press "Publish changes" for: ${toPublish.join(', ')}`);
await getDb().sql.end();
