'use server';

/**
 * A visitor's requests about their own data. A server action takes input from anyone: the number
 * comes from the signed session, and only a number a real code proved may see or change data.
 */
import { headers } from 'next/headers';
import { after } from 'next/server';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { sendWaitingToCrm } from './crm';
import * as privacy from './db/privacy';
import { getSession } from './index';
import type { PrivacyKind, VerificationToken } from './types';

const KINDS: PrivacyKind[] = [
  'access',
  'correction',
  'erasure',
  'withdraw',
  'nominee',
  'grievance',
];
const limit = createRateLimiter(10, 10 * 60_000);

/** Null without a database: there is nowhere to keep a request. */
async function sessionOf(token: VerificationToken) {
  const session = getSession(token);
  if (!session) throw new Error('Not verified.');
  const caller = callerKey(await headers());
  if (!limit.allow(session.phoneE164) || (caller && !limit.allow(caller))) {
    throw new Error('Too many requests.');
  }
  return process.env.DATABASE_URL ? session : null;
}

const clip = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) || null : null;

export async function fileRequestAction(
  token: VerificationToken,
  kind: PrivacyKind,
  details: string,
) {
  const session = await sessionOf(token);
  if (!session) return null;
  if (!KINDS.includes(kind)) throw new Error('Invalid request.');
  const filed = await privacy.fileRequest({
    phoneE164: session.phoneE164,
    kind,
    details: clip(details, 2000),
    verified: session.verified,
  });
  // A withdrawal or deletion reaches the CRM at once.
  after(sendWaitingToCrm);
  return filed;
}

/** Null for a number no real code has proved. */
export async function myDataAction(token: VerificationToken) {
  const session = await sessionOf(token);
  return session?.verified ? privacy.personDataByPhone(session.phoneE164) : null;
}

export async function correctMyDataAction(
  token: VerificationToken,
  name: string,
  email: string,
): Promise<boolean> {
  const session = await sessionOf(token);
  if (!session?.verified) return false;
  const address = clip(email, 200);
  if (address && !/^\S+@\S+\.\S+$/.test(address)) throw new Error('Invalid email.');
  await privacy.correctPerson(session.phoneE164, { name: clip(name, 100), email: address });
  return true;
}
