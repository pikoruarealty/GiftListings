/**
 * Runs the database tests against their own database, "<name>_test" beside the one in
 * .env.local, made and filled fresh: the working database may hold projects the files do not.
 */
import { spawnSync } from 'node:child_process';
import postgres from 'postgres';

const source = process.env.DATABASE_URL;
if (!source) throw new Error('DATABASE_URL is not set (see .env.example).');
const url = new URL(source);
if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname)) {
  throw new Error(`Refusing to run database tests against ${url.hostname}.`);
}
const name = `${url.pathname.slice(1)}_test`;
if (!/^\w+$/.test(name)) throw new Error('Unexpected database name.');

const admin = postgres(source, { max: 1 });
const found = await admin`select 1 from pg_database where datname = ${name}`;
if (!found.length) await admin.unsafe(`create database ${name}`);
await admin.end();

url.pathname = `/${name}`;
// The tests check the site against the sample projects.
const env = { ...process.env, DATABASE_URL: url.toString(), SEED_SAMPLES: '1' };
for (const args of [
  ['x', 'drizzle-kit', 'migrate'],
  ['scripts/seed-db.ts'],
  // One file at a time: they share the database and change what is published.
  ['x', 'vitest', 'run', 'data/db', '--no-file-parallelism'],
]) {
  const run = spawnSync('bun', args, { stdio: 'inherit', env });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
