'use client';

/** Password, then scan the code, keep the backup codes and type the first code. */
import { useActionState } from 'react';
import { Check } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { setupAuthenticatorAction, type SetupState } from '@/data/auth/actions';
import { Field } from './form';

export function AuthenticatorSetup({ alreadyOn }: { alreadyOn: boolean }) {
  const [state, run, busy] = useActionState(setupAuthenticatorAction, {
    step: 'password',
    error: null,
  } as SetupState);

  if (alreadyOn && state.step === 'password') {
    return (
      <VStack gap={3}>
        <Text>Your authenticator is set up. Sign-in asks for its code.</Text>
        <Link href="/admin">Go to the admin</Link>
      </VStack>
    );
  }

  return (
    <form action={run}>
      <VStack gap={4}>
        {state.step === 'password' ? (
          <>
            <Text>
              The admin needs an authenticator app (Google Authenticator, Microsoft Authenticator or
              similar). Enter your password and press Continue: the QR code to scan comes next.
            </Text>
            <Field label="Password" name="password" type="password" required />
          </>
        ) : (
          <>
            <input type="hidden" name="intent" value="confirm" />
            <Text>Scan this with your app.</Text>
            <HStack hAlign="center">
              {/* A data URL made on the server; next/image adds nothing to it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={state.qr}
                alt="QR code for your authenticator app"
                width={224}
                height={224}
              />
            </HStack>
            <Text type="supporting">Or type this key: {state.manualKey}</Text>
            <Text>
              Keep these backup codes somewhere safe before going on: each signs you in once if you
              lose the phone, and they are not shown again.
            </Text>
            <Grid columns={2} gap={1}>
              {state.backupCodes?.map((code) => (
                <Text key={code} type="code">
                  {code}
                </Text>
              ))}
            </Grid>
            <Field
              label="6-digit code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
            />
          </>
        )}
        {state.error ? <Banner status="error" title={state.error} /> : null}
        <HStack>
          <Button
            type="submit"
            label="Continue"
            variant="primary"
            isLoading={busy}
            icon={<Check aria-hidden="true" />}
          />
        </HStack>
      </VStack>
    </form>
  );
}
