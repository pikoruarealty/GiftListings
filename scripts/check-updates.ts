/**
 * Reads GujRERA for the published projects and drafts updates for what is new; a person then
 * publishes them in the admin ("Updates"). Run it weekly on the server. Name projects to check
 * only those.
 *
 *   bun run updates:check [name ...]
 */
import { checkPublished } from '../data/updates/check';
import { publishedRegistrations } from '../data/db/updates';
import { getDb } from '../data/db/client';

const named = process.argv.slice(2);
const ids = named.length
  ? (await publishedRegistrations()).filter((r) => named.includes(r.name)).map((r) => r.projectId)
  : undefined;
const { checked, drafts, failed } = await checkPublished(ids);
console.log(`Checked ${checked} registrations, ${drafts} updates to review.`);
for (const line of failed) console.log(`Not read: ${line}`);
await getDb().sql.end();
