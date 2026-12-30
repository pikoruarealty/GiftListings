/**
 * Reads which floor has what (offices, shops, restaurants) from the brochures commercial and
 * mixed projects already have. Paid. It only adds suggestions: nothing on the site changes until
 * a person copies them into the floor table in the admin and publishes.
 *
 *   bun run floors:read                  what would be read, and about what it costs
 *   bun run floors:read --run            read them
 *   bun run floors:read --run --limit 2  two, to try it first
 *   bun run floors:read --again          also those read before that found no floors
 *
 * Each reading is kept as it arrives, so it can be stopped and run again: what is done is skipped.
 */
import { brochuresWithoutFloors, readFloorsIntoSuggestion } from '../data/admin/reading';
import { getDb } from '../data/db/client';
import { readingAvailable } from '../lib/ai/brochure-reading';

/** US dollars a brochure, at the low and high end of what one has cost. */
const COST = [0.1, 0.15] as const;

const args = process.argv.slice(2);
const run = args.includes('--run');
const again = args.includes('--again');
const at = args.indexOf('--limit');
const limit = at >= 0 ? Number(args[at + 1]) : Infinity;
if (!(limit > 0)) throw new Error('--limit needs a number.');

const waiting = await brochuresWithoutFloors(again);
const todo = waiting.slice(0, limit);
const dollars = (each: number) => `US$${(each * todo.length).toFixed(2)}`;

if (!todo.length) {
  console.log('Every commercial or mixed project with a brochure has had its floors read.');
} else {
  console.log(`${waiting.length} brochure(s) to read for floors.`);
  for (const p of todo) console.log(`  ${p.name}`);
  console.log(`About ${dollars(COST[0])} to ${dollars(COST[1])} for ${todo.length}.`);
}

if (todo.length && !run) console.log('Nothing has been read. Add --run to read them.');
if (todo.length && run) {
  if (!readingAvailable()) throw new Error('Set OPENROUTER_API_KEY to read brochures.');
  let spent = 0;
  for (const [i, p] of todo.entries()) {
    const which = `${i + 1}/${todo.length} ${p.name}`;
    try {
      const reading = await readFloorsIntoSuggestion(p.projectId, p.mediaId);
      spent += reading.cost ?? 0;
      console.log(
        `${which}: ${reading.floors.length} floor row(s), ${reading.doubts.length} thing(s) to check. /admin/projects/${p.projectId}?tab=floors`,
      );
      for (const doubt of reading.doubts) console.log(`      ${doubt}`);
    } catch (cause) {
      // One brochure that cannot be read does not stop the rest; it is tried again next time.
      console.log(`${which}: not read. ${cause instanceof Error ? cause.message : cause}`);
    }
  }
  console.log(`Spent US$${spent.toFixed(2)}.`);
}

await getDb().sql.end();
