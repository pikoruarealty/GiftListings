/**
 * Makes the first admin, the only way in since there is no sign-up. Refuses once any admin exists.
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... bun run admin:create
 */
import { createAdmin } from '../data/auth/config';
import { users } from '../data/db/auth-schema';
import { getDb } from '../data/db/client';

const email = process.env.ADMIN_EMAIL?.trim();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD.');

const { db, sql } = getDb();
const existing = await db.select({ id: users.id }).from(users).limit(1);
if (existing.length) throw new Error('An admin already exists; refusing to create another.');

await createAdmin({ email, password, name: process.env.ADMIN_NAME?.trim() || 'Administrator' });
console.log('Admin created. Sign in at /admin/login and set up your authenticator app.');
await sql.end();
