'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { UserX } from 'lucide-react';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { ProjectLink } from '@/components/ui/project-link';
import { Skeleton } from '@/components/ui/skeleton';
import { getLeadService, getOtpService } from '@/data/client';
import type { EnquiryRecord, VerificationToken } from '@/data/types';
import { useHydrated } from '@/hooks/use-hydrated';
import { enquirySummary } from '@/lib/enquiry';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/i18n/t';

// The form library only loads for someone who still has to confirm a number.
const VerifyNumber = dynamic(() => import('./verify-number'), {
  ssr: false,
  // The height of the number field and button, so nothing moves when they arrive.
  loading: () => <Skeleton className="h-[134px] max-w-[24rem]" />,
});

function EnquiryList({
  token,
  onForget,
  onExpired,
}: {
  token: VerificationToken;
  onForget: () => void;
  onExpired: () => void;
}) {
  const t = useT();
  const [records, setRecords] = useState<EnquiryRecord[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    getOtpService()
      .checkSession(token)
      .then(async (ok) => {
        if (!live) return;
        if (!ok) return onExpired();
        const found = await getLeadService().listEnquiriesByPhone(token);
        if (live) setRecords(found);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
    // `onExpired` only clears the session, which unmounts this list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <p className="text-body-md text-on-surface-variant">
          {t('For {phone}', { phone: formatPhone(token.phoneE164) })}
        </p>
        <Button variant="tertiary" className="px-sm" onClick={onForget}>
          <UserX className="size-4" aria-hidden="true" />
          {t('Forget this number')}
        </Button>
      </div>
      {failed ? (
        <p className="text-body-md text-on-surface-variant">
          {t('These could not load. Reload to retry.')}
        </p>
      ) : !records ? (
        <Skeleton className="h-[72px]" />
      ) : records.length ? (
        <ul className="divide-y divide-outline-variant border-y border-outline-variant">
          {records.map((r) => (
            <li key={r.id} className="py-sm">
              <ProjectLink
                slug={r.projectSlug}
                className="inline-flex min-h-[44px] items-center text-title-sm text-primary hover:underline"
              >
                {r.projectName}
              </ProjectLink>
              <p className="text-body-md text-on-surface">{enquirySummary(r, t)}</p>
              <p className="text-label-md text-on-surface-variant">
                {t('Reference {code}', { code: r.reference })}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-md text-on-surface-variant">
          {t('Nothing asked for with this number yet.')}
        </p>
      )}
    </>
  );
}

/** Keyed to the confirmed phone number, not to the device. */
export function MyEnquiries() {
  const t = useT();
  const hydrated = useHydrated();
  const [verification, setVerification] = useVerification();
  const [, setContact] = useContact();

  return (
    <section aria-labelledby="enquiries-title" className="flex flex-col gap-md">
      <h2 id="enquiries-title" className="text-headline-md">
        {t('My enquiries')}
      </h2>
      {!hydrated ? (
        <Skeleton className="h-[72px]" />
      ) : verification ? (
        <EnquiryList
          key={verification.phoneE164}
          token={verification}
          onExpired={() => setVerification(null)}
          onForget={() => {
            // The name and consent belong to the person, so they go with the number.
            setVerification(null);
            setContact(null);
          }}
        />
      ) : (
        <>
          {/* Here, not in the form, so it does not wait for the form library. */}
          <p className="text-body-md text-on-surface-variant">
            {t('Enter your mobile number to see your brochures and site visits.')}
          </p>
          <VerifyNumber />
        </>
      )}
    </section>
  );
}
