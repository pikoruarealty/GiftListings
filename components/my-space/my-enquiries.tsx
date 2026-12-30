'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { CalendarClock, CalendarX, UserX, X } from 'lucide-react';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { ProjectLink } from '@/components/ui/project-link';
import { Skeleton } from '@/components/ui/skeleton';
import { getLeadService, getOtpService } from '@/data/client';
import type { EnquiryRecord, VerificationToken } from '@/data/types';
import { useHydrated } from '@/hooks/use-hydrated';
import { useNow } from '@/hooks/use-now';
import { enquirySummary, isRequest } from '@/lib/enquiry';
import { stageOf } from '@/lib/crm/status';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/i18n/t';

const CancelRequestSheet = dynamic(() => import('./cancel-request-sheet'), { ssr: false });
const VisitChangeSheet = dynamic(() => import('./visit-change-sheet'), { ssr: false });

/** Only a visit still to happen can be moved or cancelled. */
function canChange(r: EnquiryRecord, now: Date | null): boolean {
  return (
    r.type === 'site_visit' &&
    (r.status === 'requested' || r.status === 'confirmed') &&
    !!now &&
    !!r.scheduledAt &&
    Date.parse(r.scheduledAt) > now.getTime()
  );
}

/** A quotation or tour still open. */
const canCancel = (r: EnquiryRecord) => isRequest(r.kind) && stageOf(r.status) !== 'closed';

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
  const [changing, setChanging] = useState<{
    visit: EnquiryRecord;
    want: 'move' | 'cancel';
  } | null>(null);
  const [cancelling, setCancelling] = useState<EnquiryRecord | null>(null);
  const [changes, setChanges] = useState(0);
  const now = useNow();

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
  }, [token, changes]);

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
            <li key={r.id} className="py-md">
              <ProjectLink
                slug={r.projectSlug}
                className="inline-flex min-h-[44px] items-center text-title-sm text-primary hover:underline"
              >
                {r.projectName}
              </ProjectLink>
              <p className="text-body-md text-on-surface">{enquirySummary(r, t)}</p>
              <p className="text-label-md text-on-surface-variant">
                {[
                  r.status === 'cancelled' ? t('Cancelled') : null,
                  t('Reference {code}', { code: r.reference }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {canChange(r, now) ? (
                <div className="mt-xs -ml-sm flex flex-wrap gap-sm">
                  <Button
                    variant="tertiary"
                    className="px-sm"
                    onClick={() => setChanging({ visit: r, want: 'move' })}
                  >
                    <CalendarClock className="size-4" aria-hidden="true" />
                    {t('Change time')}
                  </Button>
                  <Button
                    variant="tertiary"
                    className="px-sm"
                    onClick={() => setChanging({ visit: r, want: 'cancel' })}
                  >
                    <CalendarX className="size-4" aria-hidden="true" />
                    {t('Cancel visit')}
                  </Button>
                </div>
              ) : null}
              {canCancel(r) ? (
                <div className="mt-xs -ml-sm">
                  <Button variant="tertiary" className="px-sm" onClick={() => setCancelling(r)}>
                    <X className="size-4" aria-hidden="true" />
                    {t('Cancel request')}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-md text-on-surface-variant">
          {t('Nothing asked for with this number yet.')}
        </p>
      )}
      {cancelling ? (
        <CancelRequestSheet
          request={cancelling}
          token={token}
          onClose={() => setCancelling(null)}
          onCancelled={() => {
            setCancelling(null);
            setChanges((n) => n + 1);
          }}
        />
      ) : null}
      {changing ? (
        <VisitChangeSheet
          {...changing}
          token={token}
          onClose={() => setChanging(null)}
          onChanged={() => {
            setChanging(null);
            setChanges((n) => n + 1);
          }}
        />
      ) : null}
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
            {t('Enter your mobile number to see your requests, brochures and site visits.')}
          </p>
          <VerifyNumber />
        </>
      )}
    </section>
  );
}
