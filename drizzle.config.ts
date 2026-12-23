import { loadEnvConfig } from '@next/env';
import { defineConfig } from 'drizzle-kit';

// Reads .env.local the way the site does.
loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: 'postgresql',
  schema: ['./data/db/schema.ts', './data/db/auth-schema.ts'],
  out: './data/db/migrations',
  casing: 'snake_case',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
