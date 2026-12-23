/** Runs the database tests with DATABASE_URL from .env.local. */
import { spawnSync } from 'node:child_process';

const run = spawnSync('bun', ['x', 'vitest', 'run', 'data/db'], {
  stdio: 'inherit',
  env: process.env,
});
process.exit(run.status ?? 1);
