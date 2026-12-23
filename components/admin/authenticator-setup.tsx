'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { setupAuthenticatorAction, type SetupState } from '@/data/auth/actions';
import { Field } from './form';

/** Password, then scan the code, keep the backup codes and type the first code. */
export function AuthenticatorSetup({ alreadyOn }: { alreadyOn: boolean }) {
  const [state, run, busy] = useActionState(setupAuthenticatorAction, {
    step: 'password',
    error: null,
  } as SetupState);

  if (alreadyOn && state.step === 'password') {
    return (
      <>
        <p className="text-body-md text-on-surface">
          Your authenticator is set up. Sign-in asks for its code.
        </p>
        <Link href="/admin" className="text-label-lg text-primary hover:underline">
          Go to the admin
        </Link>
      </>
    );
  }

  return (
    <form action={run} className="flex flex-col gap-md">
      {state.step === 'password' ? (
        <>
          <p className="text-body-md text-on-surface">
            The admin needs an authenticator app (Google Authenticator, Microsoft Authenticator or
            similar). Enter your password and press Continue: the QR code to scan comes next.
          </p>
          <Field label="Password" name="password" type="password" required />
        </>
      ) : (
        <>
          <input type="hidden" name="intent" value="confirm" />
          <p className="text-body-md text-on-surface">
            Scan this with your app, then type the code it shows.
          </p>
          {/* A data URL made on the server; next/image adds nothing to it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qr} alt="QR code for your authenticator app" width={224} height={224} />
          <p className="text-label-md break-all text-on-surface-variant">
            Or type this key: {state.manualKey}
          </p>
          <p className="text-body-md text-on-surface">
            Keep these backup codes somewhere safe before going on: each signs you in once if you
            lose the phone, and they are not shown again.
          </p>
          <ul className="grid grid-cols-2 gap-xs rounded-md bg-surface-container-low p-md font-mono text-body-md">
            {state.backupCodes?.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
          <Field
            label="6-digit code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
          />
        </>
      )}
      {state.error ? (
        <p role="alert" className="text-body-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy}>
        <Check className="size-4" aria-hidden="true" />
        Continue
      </Button>
    </form>
  );
}
