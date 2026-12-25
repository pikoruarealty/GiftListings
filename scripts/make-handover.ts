/**
 * `bun run handover`: the two files a server is filled from, in handover/ (never in git). The
 * catalogue goes without admin accounts or anything about visitors; send both files privately.
 */
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, statSync } from 'node:fs';

// A new table that holds anything about a person belongs in this list.
const PERSONAL = [
  'users',
  'accounts',
  'sessions',
  'two_factors',
  'verifications',
  'otp_challenge',
  'consent_log',
  'customer',
  'enquiry',
  'site_visit',
  'privacy_request',
  'access_log',
];
const CATALOGUE = 'handover/gift-catalogue.dump';
const FILES = 'handover/gift-files.tar.gz';

mkdirSync('handover', { recursive: true });
const out = openSync(CATALOGUE, 'w');
const dump = spawnSync(
  'docker',
  ['compose', 'exec', '-T', 'db', 'pg_dump', '-U', 'gift', '-d', 'gift', '-Fc'].concat(
    PERSONAL.map((table) => `--exclude-table-data=public.${table}`),
  ),
  { stdio: ['ignore', out, 'inherit'] },
);
closeSync(out);
if (dump.status !== 0) throw new Error('The database copy failed. Is it running (bun run db:up)?');

const folders = ['uploads', 'private-files'].filter((folder) => existsSync(folder));
const packed = spawnSync('tar', ['-czf', FILES, ...folders], { stdio: 'inherit' });
if (packed.status !== 0) throw new Error('Packing the files failed.');

for (const file of [CATALOGUE, FILES]) {
  console.log(`${file}  ${(statSync(file).size / 1024 / 1024).toFixed(1)} MB`);
}
console.log('Send both privately (not through git or email to a list).');
