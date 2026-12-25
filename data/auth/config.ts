/**
 * Better Auth for the admin, as PropCompare sets it up: email and password plus a code from an
 * authenticator app, and no way to sign up. Usable from the site and from scripts. There is no
 * /api/auth route: sign-in runs through server actions (data/auth/actions), which limit attempts.
 */
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { createLocalAccountIssuer } from '@better-auth/core/db';
import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { twoFactor } from 'better-auth/plugins';
import { SITE } from '@/lib/config/site';
import * as schema from '../db/auth-schema';
import { getDb } from '../db/client';

export const MIN_PASSWORD_LENGTH = 12;

function build(secret: string) {
  return betterAuth({
    database: drizzleAdapter(getDb().db, { provider: 'pg', usePlural: true, schema }),
    secret,
    baseURL: process.env.BETTER_AUTH_URL,
    advanced: {
      ipAddress: {
        ipAddressHeaders: [
          // See lib/security/rate-limit.
          ...(process.env.TRUST_CLOUDFLARE_IP === '1' ? ['cf-connecting-ip'] : []),
          'x-forwarded-for',
          'x-real-ip',
        ],
      },
      useSecureCookies: process.env.NODE_ENV === 'production',
    },
    emailAndPassword: {
      enabled: true,
      // Accounts are made by the first-admin script, never by anyone who finds the endpoint.
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true,
    },
    user: { changeEmail: { enabled: false } },
    // nextCookies must stay last.
    plugins: [twoFactor({ issuer: SITE.name }), nextCookies()],
  });
}

let auth: ReturnType<typeof build> | null = null;

export function getAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('BETTER_AUTH_SECRET (32 characters or more) is not set.');
  }
  auth ??= build(secret);
  return auth;
}

export async function createAdmin(input: { email: string; password: string; name: string }) {
  const context = await getAuth().$context;
  const email = input.email.trim().toLowerCase();
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`The password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (await context.internalAdapter.findUserByEmail(email, { includeAccounts: false })) {
    throw new Error('An account with that email already exists.');
  }
  const password = await context.password.hash(input.password);
  const user = await context.internalAdapter.createUser(
    { email, name: input.name, emailVerified: true },
    { method: 'admin' },
  );
  await context.internalAdapter.linkAccount({
    userId: user.id,
    providerId: 'credential',
    issuer: createLocalAccountIssuer('credential'),
    accountId: user.id,
    password,
  });
  return user.id;
}
