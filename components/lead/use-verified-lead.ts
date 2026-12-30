'use client';

import { useRef, useState } from 'react';
import { useVerification } from '@/components/providers/device-provider';
import { getOtpService } from '@/data/client';
import type { OtpPurpose, VerificationToken } from '@/data/types';
import { track } from '@/lib/analytics/track';

const VERIFY_ERROR = {
  wrong_code: 'That code is not right. Check it and try again.',
  expired: 'This code has expired. Go back and ask for a new one.',
  too_many_attempts: 'Too many attempts. Go back and ask for a new code.',
} as const;

/** Sends the lead. Returns null once sent, or why the details need another look. */
export type LeadAction = (token: VerificationToken) => Promise<string | null>;

/** The steps every lead form shares: details, one-time code, done. */
export function useVerifiedLead(purpose: OtpPurpose) {
  const [verification, setVerification] = useVerification();
  const [step, setStep] = useState<'details' | 'code' | 'done'>('details');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const challengeId = useRef('');
  const pending = useRef<LeadAction | null>(null);

  /** Runs one request at a time and reports a failure instead of losing it. */
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch {
      setError('Something went wrong. Please try again, or call us.');
    } finally {
      setBusy(false);
    }
  }

  async function finish(action: LeadAction, token: VerificationToken) {
    const problem = await action(token);
    setError(problem);
    setStep(problem ? 'details' : 'done');
  }

  /** A number already confirmed on this device is not asked for a code again. */
  function send(phoneE164: string, action: LeadAction) {
    void run(async () => {
      if (
        verification?.phoneE164 === phoneE164 &&
        new Date(verification.expiresAt).getTime() > Date.now() &&
        (await getOtpService().checkSession(verification))
      ) {
        await finish(action, verification);
        return;
      }
      const challenge = await getOtpService().requestOtp({ phoneE164, purpose });
      // Only the codes a request for a project needs.
      if (purpose === 'enquiry' || purpose === 'site_visit') track('code');
      challengeId.current = challenge.challengeId;
      pending.current = action;
      setCode('');
      setStep('code');
    });
  }

  function verify() {
    const action = pending.current;
    if (!action) return;
    void run(async () => {
      const result = await getOtpService().verifyOtp({ challengeId: challengeId.current, code });
      if (!result.ok) {
        setError(VERIFY_ERROR[result.reason]);
        return;
      }
      setVerification(result.token);
      await finish(action, result.token);
    });
  }

  function back() {
    setError(null);
    setStep('details');
  }

  return { step, code, setCode, error, setError, busy, send, verify, back };
}

export type VerifiedLead = ReturnType<typeof useVerifiedLead>;
