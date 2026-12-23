'use server';

/** Sign-in, the authenticator code, setting the authenticator up, and signing out. */
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { getAuth } from './config';
import { currentAdmin } from './session';

export interface FormState {
  error: string | null;
}

// Better Auth's own limits guard its HTTP routes, not calls made from here.
const attempts = createRateLimiter(10, 5 * 60_000);
const TOO_MANY = 'Too many attempts. Wait a few minutes and try again.';

async function limited(subject: string): Promise<boolean> {
  const caller = callerKey(await headers()) ?? 'local';
  return !attempts.allow(`${caller}|${subject}`);
}

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

export async function signInAction(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, 'email').trim().toLowerCase();
  const password = field(form, 'password');
  // One message for every failure: it must not say which emails have accounts.
  const wrong = { error: 'That email or password is not right.' };
  if (!email || !password) return wrong;
  if (await limited(email)) return { error: TOO_MANY };
  let needsCode = false;
  try {
    const result = await getAuth().api.signInEmail({
      body: { email, password },
      headers: await headers(),
    });
    needsCode = 'twoFactorRedirect' in result && !!result.twoFactorRedirect;
  } catch {
    return wrong;
  }
  redirect(needsCode ? '/admin/login/code' : '/admin');
}

export async function verifyCodeAction(_: FormState, form: FormData): Promise<FormState> {
  const code = field(form, 'code').replace(/\s/g, '');
  const wrong = { error: 'That code is not right, or it has expired. Try the next one.' };
  if (!code) return wrong;
  if (await limited('code')) return { error: TOO_MANY };
  try {
    // A backup code has letters and a dash; an authenticator code is six digits.
    if (/^\d{6}$/.test(code)) {
      await getAuth().api.verifyTOTP({ body: { code }, headers: await headers() });
    } else {
      await getAuth().api.verifyBackupCode({ body: { code }, headers: await headers() });
    }
  } catch {
    return wrong;
  }
  redirect('/admin');
}

export interface SetupState extends FormState {
  step: 'password' | 'verify';
  qr?: string;
  /** The same secret as text, for typing into the app. */
  manualKey?: string;
  /**
   * Single-use codes for a lost phone, shown once, beside the QR code: confirming the first code
   * replaces the session and reloads the page, so anything shown afterwards is never seen.
   */
  backupCodes?: string[];
}

export async function setupAuthenticatorAction(
  previous: SetupState,
  form: FormData,
): Promise<SetupState> {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin/login');
  if (await limited(`setup|${admin.id}`)) return { ...previous, error: TOO_MANY };

  if (field(form, 'intent') === 'confirm') {
    try {
      await getAuth().api.verifyTOTP({
        body: { code: field(form, 'code').replace(/\s/g, '') },
        headers: await headers(),
      });
    } catch {
      return { ...previous, error: 'That code is not right. Try the next one.' };
    }
    redirect('/admin');
  }

  const wrong: SetupState = { step: 'password', error: 'That password is not right.' };
  try {
    const result = await getAuth().api.enableTwoFactor({
      body: { password: field(form, 'password') },
      headers: await headers(),
    });
    if (!('totpURI' in result) || !result.totpURI) return wrong;
    return {
      step: 'verify',
      error: null,
      qr: await QRCode.toDataURL(result.totpURI, { margin: 1, width: 224 }),
      manualKey: new URL(result.totpURI).searchParams.get('secret') ?? '',
      backupCodes: result.backupCodes,
    };
  } catch {
    return wrong;
  }
}

export async function signOutAction() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect('/admin/login');
}
