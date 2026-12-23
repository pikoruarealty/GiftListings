import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from './config';

export interface Admin {
  id: string;
  email: string;
  name: string;
  twoFactorEnabled: boolean;
}

/** The admin console needs the database: the sample files have nothing to edit. */
export const adminAvailable = () => !!process.env.DATABASE_URL;

export async function currentAdmin(): Promise<Admin | null> {
  if (!adminAvailable()) return null;
  const session = await getAuth().api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  if (!session) return null;
  const { id, email, name, twoFactorEnabled } = session.user;
  return { id, email, name, twoFactorEnabled: twoFactorEnabled === true };
}

/**
 * The guard. Every admin page and every admin action calls this: a layout or a hidden button is
 * not protection. An account without an authenticator is sent to set one up first.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin/login');
  if (!admin.twoFactorEnabled) redirect('/admin/security');
  return admin;
}
