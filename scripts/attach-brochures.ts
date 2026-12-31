/**
 * `bun run brochures:attach <folder>`: attaches each "<short name>.pdf" in the folder as the
 * brochure of the project with that short name. A project that already has a brochure is left
 * alone. It lists what it would do; add `--run` to do it. A file named
 * "<short name>--<title>.pdf" is given that title instead of "Brochure".
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { addMedia, getProject, listProjects } from '../data/admin/projects';
import { getDb } from '../data/db/client';
import { MAX_UPLOAD_BYTES } from '../lib/upload-limit';
import { savePrivatePdf } from '../lib/uploads';

const args = process.argv.slice(2);
const run = args.includes('--run');
const folder = args.find((a) => a !== '--run');
if (!folder) throw new Error('Say which folder the files are in: brochures:attach <folder>');

const bySlug = new Map((await listProjects()).map((p) => [p.slug, p]));
const files = (await readdir(folder)).filter((f) => f.toLowerCase().endsWith('.pdf')).sort();
if (!files.length) console.log('No PDF files in', folder);

const toPublish: string[] = [];
let attached = 0;
for (const file of files) {
  const [slug, title = 'Brochure'] = file.slice(0, -4).split('--');
  const project = bySlug.get(slug!);
  if (!project) {
    console.log('no such project ', file);
    continue;
  }
  const found = (await getProject(project.id))!;
  const { name, publishStatus } = found.project;
  if (found.media.some((m) => m.kind === 'brochure')) {
    console.log('has one already ', name);
    continue;
  }
  const data = await readFile(join(folder, file));
  if (data.length > MAX_UPLOAD_BYTES) {
    console.log('over 25 MB      ', name, `(${file})`);
    continue;
  }
  if (!run) {
    console.log('would attach    ', name, `(${(data.length / 1024 / 1024).toFixed(1)} MB)`);
    continue;
  }
  const saved = await savePrivatePdf(data, `${slug}-brochure`);
  await addMedia({
    projectId: project.id,
    kind: 'brochure',
    title,
    altText: `${title}: ${name}`,
    accessTier: 'otp',
    sort: 1,
    ...saved,
  });
  attached += 1;
  if (publishStatus === 'published') toPublish.push(name);
  console.log('attached        ', name);
}

if (run) console.log(`\n${attached} attached.`);
else if (files.length) console.log('\nNothing has been changed. Add --run to attach them.');
if (toPublish.length) {
  console.log(`Press "Publish changes" in the admin for: ${toPublish.join(', ')}`);
}
await getDb().sql.end();
